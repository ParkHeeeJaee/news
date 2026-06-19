import { createClient } from '@supabase/supabase-js';
import Parser from 'rss-parser';
import * as cheerio from 'cheerio';
import { createHash } from 'crypto';

// Next.js App Router: 정적 캐싱 비활성화 → 매 요청마다 최신 RSS 반영
export const dynamic = 'force-dynamic';

/** 연합뉴스 연예 RSS 주소 */
const RSS_URL = 'https://www.yna.co.kr/rss/entertainment.xml';

/** 처리할 최신 기사 최대 개수 */
const MAX_ARTICLES = 10;

/**
 * Supabase 클라이언트
 * 서비스 롤 키 사용 → RLS 정책을 우회하여 읽기/쓰기 가능
 * 반드시 서버 사이드에서만 사용할 것
 */
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

/** Ollama 네이티브 API 주소 */
const OLLAMA_URL = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/v1\/?$/, '');

// User-Agent 지정으로 일부 서버의 봇 차단 우회
const rssParser = new Parser({
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; NewsFilter/1.0; +https://example.com)',
  },
});

/** URL → SHA-256 64자리 해시 (news_filters PK) */
function hashUrl(url) {
  return createHash('sha256').update(url).digest('hex');
}

/**
 * 본문을 문장 배열로 분리
 * 1차: 줄바꿈 기준, 2차: 마침표·느낌표·물음표 뒤 공백 기준 (줄바꿈 기준 5개 미만 시)
 */
function splitSentences(text) {
  // 앞뒤 공백 정리, 연속 줄바꿈 단일화
  const normalized = text
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();

  // 1차: 줄바꿈 기준 분리
  let sentences = normalized
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  // 충분한 문장이 확보되면 반환
  if (sentences.length >= 5) return sentences;

  // 2차: 마침표·느낌표·물음표 + 공백 기준 분리 (lookbehind 정규식)
  sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  return sentences;
}

/**
 * 전체 본문에서 앞 3문장 + 뒤 2문장을 추출
 * 도입부 자극적 수식어 + 말미 반전(예능 대사 여부 등)을 동시에 포착하면서 LLM 토큰 최소화
 */
function extractKeySegments(text) {
  const sentences = splitSentences(text);

  // 문장이 5개 이하이면 전체를 발췌 (최대 1,000자 제한)
  if (sentences.length <= 5) {
    return text.slice(0, 1000);
  }

  const first3 = sentences.slice(0, 3).join(' ');
  const last2  = sentences.slice(-2).join(' ');

  return `[앞 3문장] ${first3}\n\n[뒤 2문장] ${last2}`;
}

/**
 * 연합뉴스 기사 본문 스크래핑
 * 선택자 우선순위: .article-txt → .yna-article-body → .story-news article → #articleWrap .story-news → p 태그 합산(폴백)
 */
async function scrapeArticleContent(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
          '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8',
      },
      // Next.js fetch 캐시 비활성화 → 항상 최신 HTML 반환
      cache: 'no-store',
      // 🔴 타임아웃: 10초 초과 시 AbortError 발생 → catch 블록으로 이동
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      throw new Error(`HTTP 응답 오류: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // 연합뉴스 본문 선택자 목록 (우선순위 순)
    const BODY_SELECTORS = [
      '.article-txt',
      '.yna-article-body',
      '.story-news article',
      '#articleWrap .story-news',
    ];

    let content = '';

    for (const selector of BODY_SELECTORS) {
      const el = $(selector);
      if (el.length > 0) {
        // 광고·관련기사·저작권 고지 등 불필요한 하위 요소 제거
        el.find('.ad-area, .relation-news, .copyright, .article-ad, script, style').remove();
        content = el.text();
        break;
      }
    }

    // 폴백: 선택자 매칭 실패 시 p 태그 텍스트 합산
    if (!content || content.trim().length < 50) {
      // 공통 노이즈 영역 제거 후 p 태그 수집
      $('script, style, nav, header, footer, .ad-area, .copyright').remove();
      content = $('p')
        .map((_, el) => $(el).text().trim())
        .get()
        .filter((t) => t.length > 20) // 지나치게 짧은 단락 제거
        .join('\n');
    }

    return content.trim();
  } catch (error) {
    console.error(`[스크래핑 실패] URL: ${url} | 오류: ${error.message}`);
    return '';
  }
}

/**
 * Ollama 네이티브 /api/chat으로 Gemma 4를 호출하여 낚시성 여부를 판별
 * OpenAI 호환 레이어는 Gemma 4에서 response_format을 무시하는 경우가 있어 네이티브 API 사용
 */
async function classifyClickbait(title, bodyExcerpt) {
  const systemPrompt = `당신은 연예 뉴스 기사의 낚시성 제목을 필터링하고 교정하는 전문 뉴스 편집자입니다. 제공된 '원본 제목'과 '본문 발췌문(앞3+뒤2)'을 분석하여 아래 규칙 중 하나라도 해당하면 'is_clickbait'를 true로 판단하고 JSON으로 응답하세요.
1. 주어 생략 및 오인 유도: 제목에서 의도적으로 핵심 주어를 생략하거나 대명사("그", "그녀" 등)를 사용하여 포장한 경우.
2. 예능/작품 내용을 실제 사건으로 위장: 예능 예고편, 드라마 대사, SNS 해프닝을 마치 현실의 사생활 스캔들, 결별인 것처럼 묘사한 경우.
3. 감정적 과장 및 클릭 유도: "경악", "발칵", "충격" 등 객관적 사실과 무관하게 감정을 자극하는 경우.

반드시 아래 스키마의 JSON 오브젝트만 출력하세요:
{"is_clickbait": boolean, "reason": "사유 한 문장 (false면 빈 문자열)", "new_title": "교정 제목 (false면 원본 제목)"}`;

  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gemma4',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `원본 제목: ${title}\n\n본문 발췌문:\n${bodyExcerpt}` },
      ],
      format: 'json',
      stream: false,
      options: { temperature: 0.1, num_predict: 2048 },
    }),
    // 🔴 타임아웃: Gemma 4 기준 단일 추론 ~40초이므로 120초로 설정
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ollama API 오류 (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const raw = data.message?.content ?? '';
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`JSON 파싱 실패. 원시 응답: ${raw.slice(0, 200)}`);

  const parsed = JSON.parse(jsonMatch[0]);

  // is_clickbait 필드 존재 선검증 — 없으면 재시도 로직으로 전달
  if (!parsed || typeof parsed !== 'object' || !('is_clickbait' in parsed)) {
    throw new Error(`응답에 is_clickbait 필드 없음. 원시 응답: ${raw.slice(0, 200)}`);
  }

  // Boolean("false") === true 오판별 방지 — 명시적 참값만 true로 처리
  if (parsed.is_clickbait === true || parsed.is_clickbait === 1 || parsed.is_clickbait === 'true') {
    parsed.is_clickbait = true;
  } else {
    parsed.is_clickbait = false;
  }

  return parsed;
}

/** 단일 RSS 기사 처리: 캐시 조회 → (미스 시) 스크래핑 → LLM 판별 → DB 저장 */
async function processArticle(item) {
  const link      = (item.link  || '').trim();
  const title     = (item.title || '').trim();

  // 🟡 link 빈값 조기 반환 — link 없으면 hash 충돌 및 스크래핑 불가
  if (!link) {
    return {
      link_hash:      hashUrl(title || String(Date.now())), // 제목 기반 임시 해시
      original_title: title || '제목 없음',
      new_title:      title || '제목 없음',
      is_clickbait:   false,
      reason:         '기사 URL 없음 — 판별 불가',
      link:           '',
      source:         'error',
    };
  }

  const linkHash  = hashUrl(link);

  const { data: cached, error: cacheError } = await supabase
    .from('news_filters')
    .select('*')
    .eq('link_hash', linkHash)
    .maybeSingle();

  if (cacheError) {
    console.error('[캐시 조회 오류]', cacheError.message);
  }

  if (cached) {
    // link는 DB에 저장되지 않으므로 RSS 아이템에서 직접 추가
    return { ...cached, link, source: 'cache' };
  }

  const fullBody = await scrapeArticleContent(link);

  if (!fullBody || fullBody.length < 30) {
    // 스크래핑 실패: LLM 판별 불가이므로 DB 미저장 후 오류 레코드 반환
    return {
      link_hash:      linkHash,
      original_title: title,
      new_title:      title,
      is_clickbait:   false,
      reason:         '본문 스크래핑 실패로 판별 불가',
      link,
      source:         'error',
    };
  }

  const excerpt = extractKeySegments(fullBody);

  if (excerpt.length < 20) {
    return {
      link_hash:      linkHash,
      original_title: title,
      new_title:      title,
      is_clickbait:   false,
      reason:         '본문 발췌 실패로 판별 불가',
      link,
      source:         'error',
    };
  }

  let classification;
  let lastLlmError;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      classification = await classifyClickbait(title, excerpt);
      break; // 성공 시 루프 종료
    } catch (err) {
      lastLlmError = err;
      if (attempt < 2) {
        // 🟢 1회 재시도: 일시적 JSON 파싱 실패 등 흡수
        console.warn(`[LLM 재시도 ${attempt}/2] 제목: "${title}" | 사유: ${err.message}`);
      }
    }
  }

  if (!classification || typeof classification.is_clickbait !== 'boolean') {
    console.error(`[LLM 최종 실패] 제목: "${title}" | 오류: ${lastLlmError?.message}`);
    return {
      link_hash:      linkHash,
      original_title: title,
      new_title:      title,
      is_clickbait:   false,
      reason:         `LLM 판별 실패 (2회 시도): ${lastLlmError?.message ?? '알 수 없는 오류'}`,
      link,
      source:         'error',
    };
  }

  // link는 DB 컬럼이 없으므로 upsert 대상 record에서 제외
  const record = {
    link_hash:      linkHash,
    original_title: title,
    new_title:      classification.new_title  || title,
    is_clickbait:   classification.is_clickbait ?? false,
    reason:         classification.reason     || '',
  };

  const { error: upsertError } = await supabase
    .from('news_filters')
    .upsert(record, { onConflict: 'link_hash' });

  if (upsertError) {
    // DB 저장 실패는 치명적 오류가 아님 — 로그만 남기고 결과는 정상 반환
    console.error('[DB 저장 오류]', upsertError.message);
  }

  return { ...record, link, source: 'new' };
}

/** GET /api/news — RSS 파싱 후 MAX_ARTICLES 건 낚시성 판별 결과를 JSON 반환 */
export async function GET() {
  try {
    let feed;
    try {
      feed = await rssParser.parseURL(RSS_URL);
    } catch (rssError) {
      console.error('[RSS 파싱 오류]', rssError.message);
      return Response.json(
        { success: false, error: `RSS 피드 파싱 실패: ${rssError.message}` },
        { status: 502 },
      );
    }

    const articles = (feed.items || []).slice(0, MAX_ARTICLES);

    if (articles.length === 0) {
      return Response.json(
        { success: false, error: 'RSS 피드에 기사가 없습니다.' },
        { status: 502 },
      );
    }

    const results = [];
    for (const article of articles) {
      try {
        const result = await processArticle(article);
        results.push(result);
      } catch (error) {
        // 🔴 경로 C: link_hash·link 추가 — React key 안정성 및 원문 링크 보장
        console.error(`[기사 처리 예외] "${article.title}":`, error.message);
        results.push({
          link_hash:      createHash('sha256')
                            .update(article.link || article.title || String(Date.now()))
                            .digest('hex'),
          original_title: article.title || '제목 없음',
          new_title:      article.title || '제목 없음',
          is_clickbait:   false,
          reason:         `예기치 않은 오류: ${error.message}`,
          link:           article.link || '',
          source:         'error',
        });
      }
    }

    const meta = {
      total:     results.length,
      cached:    results.filter((r) => r.source === 'cache').length,
      new:       results.filter((r) => r.source === 'new').length,
      error:     results.filter((r) => r.source === 'error').length,
      clickbait: results.filter((r) => r.is_clickbait === true).length,
    };

    return Response.json({ success: true, meta, data: results });

  } catch (error) {
    console.error('[GET 핸들러 치명적 오류]', error);
    return Response.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
