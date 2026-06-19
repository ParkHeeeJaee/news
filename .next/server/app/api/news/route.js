/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
(() => {
var exports = {};
exports.id = "app/api/news/route";
exports.ids = ["app/api/news/route"];
exports.modules = {

/***/ "(rsc)/./app/api/news/route.js":
/*!*******************************!*\
  !*** ./app/api/news/route.js ***!
  \*******************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   GET: () => (/* binding */ GET),\n/* harmony export */   dynamic: () => (/* binding */ dynamic)\n/* harmony export */ });\n/* harmony import */ var _supabase_supabase_js__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! @supabase/supabase-js */ \"(rsc)/./node_modules/@supabase/supabase-js/dist/index.mjs\");\n/* harmony import */ var rss_parser__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! rss-parser */ \"(rsc)/./node_modules/rss-parser/index.js\");\n/* harmony import */ var rss_parser__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(rss_parser__WEBPACK_IMPORTED_MODULE_0__);\n/* harmony import */ var cheerio__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! cheerio */ \"(rsc)/./node_modules/cheerio/dist/esm/index.js\");\n/* harmony import */ var crypto__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! crypto */ \"crypto\");\n/* harmony import */ var crypto__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(crypto__WEBPACK_IMPORTED_MODULE_2__);\n\n\n\n\n// Next.js App Router: 정적 캐싱 비활성화 → 매 요청마다 최신 RSS 반영\nconst dynamic = 'force-dynamic';\n/** 연합뉴스 연예 RSS 주소 */ const RSS_URL = 'https://www.yna.co.kr/rss/entertainment.xml';\n/** 처리할 최신 기사 최대 개수 */ const MAX_ARTICLES = 10;\n/**\n * Supabase 클라이언트\n * 서비스 롤 키 사용 → RLS 정책을 우회하여 읽기/쓰기 가능\n * 반드시 서버 사이드에서만 사용할 것\n */ const supabase = (0,_supabase_supabase_js__WEBPACK_IMPORTED_MODULE_3__.createClient)(\"https://placeholder.supabase.co\", process.env.SUPABASE_SERVICE_ROLE_KEY);\n/** Ollama 네이티브 API 주소 */ const OLLAMA_URL = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\\/v1\\/?$/, '');\n// User-Agent 지정으로 일부 서버의 봇 차단 우회\nconst rssParser = new (rss_parser__WEBPACK_IMPORTED_MODULE_0___default())({\n    headers: {\n        'User-Agent': 'Mozilla/5.0 (compatible; NewsFilter/1.0; +https://example.com)'\n    }\n});\n/** URL → SHA-256 64자리 해시 (news_filters PK) */ function hashUrl(url) {\n    return (0,crypto__WEBPACK_IMPORTED_MODULE_2__.createHash)('sha256').update(url).digest('hex');\n}\n/**\n * 본문을 문장 배열로 분리\n * 1차: 줄바꿈 기준, 2차: 마침표·느낌표·물음표 뒤 공백 기준 (줄바꿈 기준 5개 미만 시)\n */ function splitSentences(text) {\n    // 앞뒤 공백 정리, 연속 줄바꿈 단일화\n    const normalized = text.replace(/\\s*\\n\\s*/g, '\\n').replace(/\\n{2,}/g, '\\n').trim();\n    // 1차: 줄바꿈 기준 분리\n    let sentences = normalized.split('\\n').map((s)=>s.trim()).filter((s)=>s.length > 10);\n    // 충분한 문장이 확보되면 반환\n    if (sentences.length >= 5) return sentences;\n    // 2차: 마침표·느낌표·물음표 + 공백 기준 분리 (lookbehind 정규식)\n    sentences = normalized.split(/(?<=[.!?])\\s+/).map((s)=>s.trim()).filter((s)=>s.length > 10);\n    return sentences;\n}\n/**\n * 전체 본문에서 앞 3문장 + 뒤 2문장을 추출\n * 도입부 자극적 수식어 + 말미 반전(예능 대사 여부 등)을 동시에 포착하면서 LLM 토큰 최소화\n */ function extractKeySegments(text) {\n    const sentences = splitSentences(text);\n    // 문장이 5개 이하이면 전체를 발췌 (최대 1,000자 제한)\n    if (sentences.length <= 5) {\n        return text.slice(0, 1000);\n    }\n    const first3 = sentences.slice(0, 3).join(' ');\n    const last2 = sentences.slice(-2).join(' ');\n    return `[앞 3문장] ${first3}\\n\\n[뒤 2문장] ${last2}`;\n}\n/**\n * 연합뉴스 기사 본문 스크래핑\n * 선택자 우선순위: .article-txt → .yna-article-body → .story-news article → #articleWrap .story-news → p 태그 합산(폴백)\n */ async function scrapeArticleContent(url) {\n    try {\n        const response = await fetch(url, {\n            headers: {\n                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' + '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',\n                Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',\n                'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8'\n            },\n            // Next.js fetch 캐시 비활성화 → 항상 최신 HTML 반환\n            cache: 'no-store',\n            // 🔴 타임아웃: 10초 초과 시 AbortError 발생 → catch 블록으로 이동\n            signal: AbortSignal.timeout(10000)\n        });\n        if (!response.ok) {\n            throw new Error(`HTTP 응답 오류: ${response.status} ${response.statusText}`);\n        }\n        const html = await response.text();\n        const $ = cheerio__WEBPACK_IMPORTED_MODULE_1__.load(html);\n        // 연합뉴스 본문 선택자 목록 (우선순위 순)\n        const BODY_SELECTORS = [\n            '.article-txt',\n            '.yna-article-body',\n            '.story-news article',\n            '#articleWrap .story-news'\n        ];\n        let content = '';\n        for (const selector of BODY_SELECTORS){\n            const el = $(selector);\n            if (el.length > 0) {\n                // 광고·관련기사·저작권 고지 등 불필요한 하위 요소 제거\n                el.find('.ad-area, .relation-news, .copyright, .article-ad, script, style').remove();\n                content = el.text();\n                break;\n            }\n        }\n        // 폴백: 선택자 매칭 실패 시 p 태그 텍스트 합산\n        if (!content || content.trim().length < 50) {\n            // 공통 노이즈 영역 제거 후 p 태그 수집\n            $('script, style, nav, header, footer, .ad-area, .copyright').remove();\n            content = $('p').map((_, el)=>$(el).text().trim()).get().filter((t)=>t.length > 20) // 지나치게 짧은 단락 제거\n            .join('\\n');\n        }\n        return content.trim();\n    } catch (error) {\n        console.error(`[스크래핑 실패] URL: ${url} | 오류: ${error.message}`);\n        return '';\n    }\n}\n/**\n * Ollama 네이티브 /api/chat으로 Gemma 4를 호출하여 낚시성 여부를 판별\n * OpenAI 호환 레이어는 Gemma 4에서 response_format을 무시하는 경우가 있어 네이티브 API 사용\n */ async function classifyClickbait(title, bodyExcerpt) {\n    const systemPrompt = `당신은 연예 뉴스 기사의 낚시성 제목을 필터링하고 교정하는 전문 뉴스 편집자입니다. 제공된 '원본 제목'과 '본문 발췌문(앞3+뒤2)'을 분석하여 아래 규칙 중 하나라도 해당하면 'is_clickbait'를 true로 판단하고 JSON으로 응답하세요.\n1. 주어 생략 및 오인 유도: 제목에서 의도적으로 핵심 주어를 생략하거나 대명사(\"그\", \"그녀\" 등)를 사용하여 포장한 경우.\n2. 예능/작품 내용을 실제 사건으로 위장: 예능 예고편, 드라마 대사, SNS 해프닝을 마치 현실의 사생활 스캔들, 결별인 것처럼 묘사한 경우.\n3. 감정적 과장 및 클릭 유도: \"경악\", \"발칵\", \"충격\" 등 객관적 사실과 무관하게 감정을 자극하는 경우.\n\n반드시 아래 스키마의 JSON 오브젝트만 출력하세요:\n{\"is_clickbait\": boolean, \"reason\": \"사유 한 문장 (false면 빈 문자열)\", \"new_title\": \"교정 제목 (false면 원본 제목)\"}`;\n    const res = await fetch(`${OLLAMA_URL}/api/chat`, {\n        method: 'POST',\n        headers: {\n            'Content-Type': 'application/json'\n        },\n        body: JSON.stringify({\n            model: 'gemma4',\n            messages: [\n                {\n                    role: 'system',\n                    content: systemPrompt\n                },\n                {\n                    role: 'user',\n                    content: `원본 제목: ${title}\\n\\n본문 발췌문:\\n${bodyExcerpt}`\n                }\n            ],\n            format: 'json',\n            stream: false,\n            options: {\n                temperature: 0.1,\n                num_predict: 2048\n            }\n        }),\n        // 🔴 타임아웃: Gemma 4 기준 단일 추론 ~40초이므로 120초로 설정\n        signal: AbortSignal.timeout(120000)\n    });\n    if (!res.ok) {\n        const errText = await res.text();\n        throw new Error(`Ollama API 오류 (${res.status}): ${errText}`);\n    }\n    const data = await res.json();\n    const raw = data.message?.content ?? '';\n    const jsonMatch = raw.match(/\\{[\\s\\S]*\\}/);\n    if (!jsonMatch) throw new Error(`JSON 파싱 실패. 원시 응답: ${raw.slice(0, 200)}`);\n    const parsed = JSON.parse(jsonMatch[0]);\n    // is_clickbait 필드 존재 선검증 — 없으면 재시도 로직으로 전달\n    if (!parsed || typeof parsed !== 'object' || !('is_clickbait' in parsed)) {\n        throw new Error(`응답에 is_clickbait 필드 없음. 원시 응답: ${raw.slice(0, 200)}`);\n    }\n    // Boolean(\"false\") === true 오판별 방지 — 명시적 참값만 true로 처리\n    if (parsed.is_clickbait === true || parsed.is_clickbait === 1 || parsed.is_clickbait === 'true') {\n        parsed.is_clickbait = true;\n    } else {\n        parsed.is_clickbait = false;\n    }\n    return parsed;\n}\n/** 단일 RSS 기사 처리: 캐시 조회 → (미스 시) 스크래핑 → LLM 판별 → DB 저장 */ async function processArticle(item) {\n    const link = (item.link || '').trim();\n    const title = (item.title || '').trim();\n    // 🟡 link 빈값 조기 반환 — link 없으면 hash 충돌 및 스크래핑 불가\n    if (!link) {\n        return {\n            link_hash: hashUrl(title || String(Date.now())),\n            original_title: title || '제목 없음',\n            new_title: title || '제목 없음',\n            is_clickbait: false,\n            reason: '기사 URL 없음 — 판별 불가',\n            link: '',\n            source: 'error'\n        };\n    }\n    const linkHash = hashUrl(link);\n    const { data: cached, error: cacheError } = await supabase.from('news_filters').select('*').eq('link_hash', linkHash).maybeSingle();\n    if (cacheError) {\n        console.error('[캐시 조회 오류]', cacheError.message);\n    }\n    if (cached) {\n        // link는 DB에 저장되지 않으므로 RSS 아이템에서 직접 추가\n        return {\n            ...cached,\n            link,\n            source: 'cache'\n        };\n    }\n    const fullBody = await scrapeArticleContent(link);\n    if (!fullBody || fullBody.length < 30) {\n        // 스크래핑 실패: LLM 판별 불가이므로 DB 미저장 후 오류 레코드 반환\n        return {\n            link_hash: linkHash,\n            original_title: title,\n            new_title: title,\n            is_clickbait: false,\n            reason: '본문 스크래핑 실패로 판별 불가',\n            link,\n            source: 'error'\n        };\n    }\n    const excerpt = extractKeySegments(fullBody);\n    if (excerpt.length < 20) {\n        return {\n            link_hash: linkHash,\n            original_title: title,\n            new_title: title,\n            is_clickbait: false,\n            reason: '본문 발췌 실패로 판별 불가',\n            link,\n            source: 'error'\n        };\n    }\n    let classification;\n    let lastLlmError;\n    for(let attempt = 1; attempt <= 2; attempt++){\n        try {\n            classification = await classifyClickbait(title, excerpt);\n            break; // 성공 시 루프 종료\n        } catch (err) {\n            lastLlmError = err;\n            if (attempt < 2) {\n                // 🟢 1회 재시도: 일시적 JSON 파싱 실패 등 흡수\n                console.warn(`[LLM 재시도 ${attempt}/2] 제목: \"${title}\" | 사유: ${err.message}`);\n            }\n        }\n    }\n    if (!classification || typeof classification.is_clickbait !== 'boolean') {\n        console.error(`[LLM 최종 실패] 제목: \"${title}\" | 오류: ${lastLlmError?.message}`);\n        return {\n            link_hash: linkHash,\n            original_title: title,\n            new_title: title,\n            is_clickbait: false,\n            reason: `LLM 판별 실패 (2회 시도): ${lastLlmError?.message ?? '알 수 없는 오류'}`,\n            link,\n            source: 'error'\n        };\n    }\n    // link는 DB 컬럼이 없으므로 upsert 대상 record에서 제외\n    const record = {\n        link_hash: linkHash,\n        original_title: title,\n        new_title: classification.new_title || title,\n        is_clickbait: classification.is_clickbait ?? false,\n        reason: classification.reason || ''\n    };\n    const { error: upsertError } = await supabase.from('news_filters').upsert(record, {\n        onConflict: 'link_hash'\n    });\n    if (upsertError) {\n        // DB 저장 실패는 치명적 오류가 아님 — 로그만 남기고 결과는 정상 반환\n        console.error('[DB 저장 오류]', upsertError.message);\n    }\n    return {\n        ...record,\n        link,\n        source: 'new'\n    };\n}\n/** GET /api/news — RSS 파싱 후 MAX_ARTICLES 건 낚시성 판별 결과를 JSON 반환 */ async function GET() {\n    try {\n        let feed;\n        try {\n            feed = await rssParser.parseURL(RSS_URL);\n        } catch (rssError) {\n            console.error('[RSS 파싱 오류]', rssError.message);\n            return Response.json({\n                success: false,\n                error: `RSS 피드 파싱 실패: ${rssError.message}`\n            }, {\n                status: 502\n            });\n        }\n        const articles = (feed.items || []).slice(0, MAX_ARTICLES);\n        if (articles.length === 0) {\n            return Response.json({\n                success: false,\n                error: 'RSS 피드에 기사가 없습니다.'\n            }, {\n                status: 502\n            });\n        }\n        const results = [];\n        for (const article of articles){\n            try {\n                const result = await processArticle(article);\n                results.push(result);\n            } catch (error) {\n                // 🔴 경로 C: link_hash·link 추가 — React key 안정성 및 원문 링크 보장\n                console.error(`[기사 처리 예외] \"${article.title}\":`, error.message);\n                results.push({\n                    link_hash: (0,crypto__WEBPACK_IMPORTED_MODULE_2__.createHash)('sha256').update(article.link || article.title || String(Date.now())).digest('hex'),\n                    original_title: article.title || '제목 없음',\n                    new_title: article.title || '제목 없음',\n                    is_clickbait: false,\n                    reason: `예기치 않은 오류: ${error.message}`,\n                    link: article.link || '',\n                    source: 'error'\n                });\n            }\n        }\n        const meta = {\n            total: results.length,\n            cached: results.filter((r)=>r.source === 'cache').length,\n            new: results.filter((r)=>r.source === 'new').length,\n            error: results.filter((r)=>r.source === 'error').length,\n            clickbait: results.filter((r)=>r.is_clickbait === true).length\n        };\n        return Response.json({\n            success: true,\n            meta,\n            data: results\n        });\n    } catch (error) {\n        console.error('[GET 핸들러 치명적 오류]', error);\n        return Response.json({\n            success: false,\n            error: error.message\n        }, {\n            status: 500\n        });\n    }\n}\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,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RiIsInNvdXJjZXMiOlsiL1VzZXJzL3BhcmtoZWVqYWUvRGVza3RvcC/hhIbhha7hhIzhhaYg4YSR4YWp4Yav4YSD4YWlL2FwcC9hcGkvbmV3cy9yb3V0ZS5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBjcmVhdGVDbGllbnQgfSBmcm9tICdAc3VwYWJhc2Uvc3VwYWJhc2UtanMnO1xuaW1wb3J0IFBhcnNlciBmcm9tICdyc3MtcGFyc2VyJztcbmltcG9ydCAqIGFzIGNoZWVyaW8gZnJvbSAnY2hlZXJpbyc7XG5pbXBvcnQgeyBjcmVhdGVIYXNoIH0gZnJvbSAnY3J5cHRvJztcblxuLy8gTmV4dC5qcyBBcHAgUm91dGVyOiDsoJXsoIEg7LqQ7IuxIOu5hO2ZnOyEse2ZlCDihpIg66ekIOyalOyyreuniOuLpCDstZzsi6AgUlNTIOuwmOyYgVxuZXhwb3J0IGNvbnN0IGR5bmFtaWMgPSAnZm9yY2UtZHluYW1pYyc7XG5cbi8qKiDsl7DtlanribTsiqQg7Jew7JiIIFJTUyDso7zshowgKi9cbmNvbnN0IFJTU19VUkwgPSAnaHR0cHM6Ly93d3cueW5hLmNvLmtyL3Jzcy9lbnRlcnRhaW5tZW50LnhtbCc7XG5cbi8qKiDsspjrpqztlaAg7LWc7IugIOq4sOyCrCDstZzrjIAg6rCc7IiYICovXG5jb25zdCBNQVhfQVJUSUNMRVMgPSAxMDtcblxuLyoqXG4gKiBTdXBhYmFzZSDtgbTrnbzsnbTslrjtirhcbiAqIOyEnOu5hOyKpCDroaQg7YKkIOyCrOyaqSDihpIgUkxTIOygleyxheydhCDsmrDtmoztlZjsl6wg7J296riwL+yTsOq4sCDqsIDriqVcbiAqIOuwmOuTnOyLnCDshJzrsoQg7IKs7J2065Oc7JeQ7ISc66eMIOyCrOyaqe2VoCDqsoNcbiAqL1xuY29uc3Qgc3VwYWJhc2UgPSBjcmVhdGVDbGllbnQoXG4gIHByb2Nlc3MuZW52Lk5FWFRfUFVCTElDX1NVUEFCQVNFX1VSTCxcbiAgcHJvY2Vzcy5lbnYuU1VQQUJBU0VfU0VSVklDRV9ST0xFX0tFWSxcbik7XG5cbi8qKiBPbGxhbWEg64Sk7J207Yuw67iMIEFQSSDso7zshowgKi9cbmNvbnN0IE9MTEFNQV9VUkwgPSAocHJvY2Vzcy5lbnYuT0xMQU1BX0JBU0VfVVJMIHx8ICdodHRwOi8vbG9jYWxob3N0OjExNDM0JykucmVwbGFjZSgvXFwvdjFcXC8/JC8sICcnKTtcblxuLy8gVXNlci1BZ2VudCDsp4DsoJXsnLzroZwg7J2867aAIOyEnOuyhOydmCDrtIcg7LCo64uoIOyasO2ajFxuY29uc3QgcnNzUGFyc2VyID0gbmV3IFBhcnNlcih7XG4gIGhlYWRlcnM6IHtcbiAgICAnVXNlci1BZ2VudCc6ICdNb3ppbGxhLzUuMCAoY29tcGF0aWJsZTsgTmV3c0ZpbHRlci8xLjA7ICtodHRwczovL2V4YW1wbGUuY29tKScsXG4gIH0sXG59KTtcblxuLyoqIFVSTCDihpIgU0hBLTI1NiA2NOyekOumrCDtlbTsi5wgKG5ld3NfZmlsdGVycyBQSykgKi9cbmZ1bmN0aW9uIGhhc2hVcmwodXJsKSB7XG4gIHJldHVybiBjcmVhdGVIYXNoKCdzaGEyNTYnKS51cGRhdGUodXJsKS5kaWdlc3QoJ2hleCcpO1xufVxuXG4vKipcbiAqIOuzuOusuOydhCDrrLjsnqUg67Cw7Je066GcIOu2hOumrFxuICogMeywqDog7KSE67CU6r+IIOq4sOykgCwgMuywqDog66eI7Lmo7ZGcwrfripDrgoztkZzCt+usvOydjO2RnCDrkqQg6rO167CxIOq4sOykgCAo7KSE67CU6r+IIOq4sOykgCA16rCcIOuvuOunjCDsi5wpXG4gKi9cbmZ1bmN0aW9uIHNwbGl0U2VudGVuY2VzKHRleHQpIHtcbiAgLy8g7JWe65KkIOqzteuwsSDsoJXrpqwsIOyXsOyGjSDspITrsJTqv4gg64uo7J287ZmUXG4gIGNvbnN0IG5vcm1hbGl6ZWQgPSB0ZXh0XG4gICAgLnJlcGxhY2UoL1xccypcXG5cXHMqL2csICdcXG4nKVxuICAgIC5yZXBsYWNlKC9cXG57Mix9L2csICdcXG4nKVxuICAgIC50cmltKCk7XG5cbiAgLy8gMeywqDog7KSE67CU6r+IIOq4sOykgCDrtoTrpqxcbiAgbGV0IHNlbnRlbmNlcyA9IG5vcm1hbGl6ZWRcbiAgICAuc3BsaXQoJ1xcbicpXG4gICAgLm1hcCgocykgPT4gcy50cmltKCkpXG4gICAgLmZpbHRlcigocykgPT4gcy5sZW5ndGggPiAxMCk7XG5cbiAgLy8g7Lap67aE7ZWcIOusuOyepeydtCDtmZXrs7TrkJjrqbQg67CY7ZmYXG4gIGlmIChzZW50ZW5jZXMubGVuZ3RoID49IDUpIHJldHVybiBzZW50ZW5jZXM7XG5cbiAgLy8gMuywqDog66eI7Lmo7ZGcwrfripDrgoztkZzCt+usvOydjO2RnCArIOqzteuwsSDquLDspIAg67aE66asIChsb29rYmVoaW5kIOygleq3nOyLnSlcbiAgc2VudGVuY2VzID0gbm9ybWFsaXplZFxuICAgIC5zcGxpdCgvKD88PVsuIT9dKVxccysvKVxuICAgIC5tYXAoKHMpID0+IHMudHJpbSgpKVxuICAgIC5maWx0ZXIoKHMpID0+IHMubGVuZ3RoID4gMTApO1xuXG4gIHJldHVybiBzZW50ZW5jZXM7XG59XG5cbi8qKlxuICog7KCE7LK0IOuzuOusuOyXkOyEnCDslZ4gM+usuOyepSArIOuSpCAy66y47J6l7J2EIOy2lOy2nFxuICog64+E7J6F67aAIOyekOq3ueyggSDsiJjsi53slrQgKyDrp5Drr7gg67CY7KCEKOyYiOuKpSDrjIDsgqwg7Jes67aAIOuTsSnsnYQg64+Z7Iuc7JeQIO2PrOywqe2VmOuptOyEnCBMTE0g7Yag7YGwIOy1nOyGjO2ZlFxuICovXG5mdW5jdGlvbiBleHRyYWN0S2V5U2VnbWVudHModGV4dCkge1xuICBjb25zdCBzZW50ZW5jZXMgPSBzcGxpdFNlbnRlbmNlcyh0ZXh0KTtcblxuICAvLyDrrLjsnqXsnbQgNeqwnCDsnbTtlZjsnbTrqbQg7KCE7LK066W8IOuwnOy3jCAo7LWc64yAIDEsMDAw7J6QIOygnO2VnClcbiAgaWYgKHNlbnRlbmNlcy5sZW5ndGggPD0gNSkge1xuICAgIHJldHVybiB0ZXh0LnNsaWNlKDAsIDEwMDApO1xuICB9XG5cbiAgY29uc3QgZmlyc3QzID0gc2VudGVuY2VzLnNsaWNlKDAsIDMpLmpvaW4oJyAnKTtcbiAgY29uc3QgbGFzdDIgID0gc2VudGVuY2VzLnNsaWNlKC0yKS5qb2luKCcgJyk7XG5cbiAgcmV0dXJuIGBb7JWeIDPrrLjsnqVdICR7Zmlyc3QzfVxcblxcblvrkqQgMuusuOyepV0gJHtsYXN0Mn1gO1xufVxuXG4vKipcbiAqIOyXsO2VqeuJtOyKpCDquLDsgqwg67O466y4IOyKpO2BrOuemO2VkVxuICog7ISg7YOd7J6QIOyasOyEoOyInOychDogLmFydGljbGUtdHh0IOKGkiAueW5hLWFydGljbGUtYm9keSDihpIgLnN0b3J5LW5ld3MgYXJ0aWNsZSDihpIgI2FydGljbGVXcmFwIC5zdG9yeS1uZXdzIOKGkiBwIO2DnOq3uCDtlansgrAo7Y+067CxKVxuICovXG5hc3luYyBmdW5jdGlvbiBzY3JhcGVBcnRpY2xlQ29udGVudCh1cmwpIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IGZldGNoKHVybCwge1xuICAgICAgaGVhZGVyczoge1xuICAgICAgICAnVXNlci1BZ2VudCc6XG4gICAgICAgICAgJ01vemlsbGEvNS4wIChXaW5kb3dzIE5UIDEwLjA7IFdpbjY0OyB4NjQpIEFwcGxlV2ViS2l0LzUzNy4zNiAnICtcbiAgICAgICAgICAnKEtIVE1MLCBsaWtlIEdlY2tvKSBDaHJvbWUvMTIwLjAuMC4wIFNhZmFyaS81MzcuMzYnLFxuICAgICAgICBBY2NlcHQ6ICd0ZXh0L2h0bWwsYXBwbGljYXRpb24veGh0bWwreG1sLGFwcGxpY2F0aW9uL3htbDtxPTAuOSwqLyo7cT0wLjgnLFxuICAgICAgICAnQWNjZXB0LUxhbmd1YWdlJzogJ2tvLUtSLGtvO3E9MC45LGVuLVVTO3E9MC44JyxcbiAgICAgIH0sXG4gICAgICAvLyBOZXh0LmpzIGZldGNoIOy6kOyLnCDruYTtmZzshLHtmZQg4oaSIO2VreyDgSDstZzsi6AgSFRNTCDrsJjtmZhcbiAgICAgIGNhY2hlOiAnbm8tc3RvcmUnLFxuICAgICAgLy8g8J+UtCDtg4DsnoTslYTsm4M6IDEw7LSIIOy0iOqzvCDsi5wgQWJvcnRFcnJvciDrsJzsg50g4oaSIGNhdGNoIOu4lOuhneycvOuhnCDsnbTrj5lcbiAgICAgIHNpZ25hbDogQWJvcnRTaWduYWwudGltZW91dCgxMF8wMDApLFxuICAgIH0pO1xuXG4gICAgaWYgKCFyZXNwb25zZS5vaykge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKGBIVFRQIOydkeuLtSDsmKTrpZg6ICR7cmVzcG9uc2Uuc3RhdHVzfSAke3Jlc3BvbnNlLnN0YXR1c1RleHR9YCk7XG4gICAgfVxuXG4gICAgY29uc3QgaHRtbCA9IGF3YWl0IHJlc3BvbnNlLnRleHQoKTtcbiAgICBjb25zdCAkID0gY2hlZXJpby5sb2FkKGh0bWwpO1xuXG4gICAgLy8g7Jew7ZWp64m07IqkIOuzuOusuCDshKDtg53snpAg66qp66GdICjsmrDshKDsiJzsnIQg7IicKVxuICAgIGNvbnN0IEJPRFlfU0VMRUNUT1JTID0gW1xuICAgICAgJy5hcnRpY2xlLXR4dCcsXG4gICAgICAnLnluYS1hcnRpY2xlLWJvZHknLFxuICAgICAgJy5zdG9yeS1uZXdzIGFydGljbGUnLFxuICAgICAgJyNhcnRpY2xlV3JhcCAuc3RvcnktbmV3cycsXG4gICAgXTtcblxuICAgIGxldCBjb250ZW50ID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IHNlbGVjdG9yIG9mIEJPRFlfU0VMRUNUT1JTKSB7XG4gICAgICBjb25zdCBlbCA9ICQoc2VsZWN0b3IpO1xuICAgICAgaWYgKGVsLmxlbmd0aCA+IDApIHtcbiAgICAgICAgLy8g6rSR6rOgwrfqtIDroKjquLDsgqzCt+yggOyekeq2jCDqs6Dsp4Ag65OxIOu2iO2VhOyalO2VnCDtlZjsnIQg7JqU7IaMIOygnOqxsFxuICAgICAgICBlbC5maW5kKCcuYWQtYXJlYSwgLnJlbGF0aW9uLW5ld3MsIC5jb3B5cmlnaHQsIC5hcnRpY2xlLWFkLCBzY3JpcHQsIHN0eWxlJykucmVtb3ZlKCk7XG4gICAgICAgIGNvbnRlbnQgPSBlbC50ZXh0KCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIO2PtOuwsTog7ISg7YOd7J6QIOunpOy5rSDsi6TtjKgg7IucIHAg7YOc6re4IO2FjeyKpO2KuCDtlansgrBcbiAgICBpZiAoIWNvbnRlbnQgfHwgY29udGVudC50cmltKCkubGVuZ3RoIDwgNTApIHtcbiAgICAgIC8vIOqzte2GtSDrhbjsnbTspogg7JiB7JetIOygnOqxsCDtm4QgcCDtg5zqt7gg7IiY7KeRXG4gICAgICAkKCdzY3JpcHQsIHN0eWxlLCBuYXYsIGhlYWRlciwgZm9vdGVyLCAuYWQtYXJlYSwgLmNvcHlyaWdodCcpLnJlbW92ZSgpO1xuICAgICAgY29udGVudCA9ICQoJ3AnKVxuICAgICAgICAubWFwKChfLCBlbCkgPT4gJChlbCkudGV4dCgpLnRyaW0oKSlcbiAgICAgICAgLmdldCgpXG4gICAgICAgIC5maWx0ZXIoKHQpID0+IHQubGVuZ3RoID4gMjApIC8vIOyngOuCmOy5mOqyjCDsp6fsnYAg64uo6529IOygnOqxsFxuICAgICAgICAuam9pbignXFxuJyk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbnRlbnQudHJpbSgpO1xuICB9IGNhdGNoIChlcnJvcikge1xuICAgIGNvbnNvbGUuZXJyb3IoYFvsiqTtgazrnpjtlZEg7Iuk7YyoXSBVUkw6ICR7dXJsfSB8IOyYpOulmDogJHtlcnJvci5tZXNzYWdlfWApO1xuICAgIHJldHVybiAnJztcbiAgfVxufVxuXG4vKipcbiAqIE9sbGFtYSDrhKTsnbTti7DruIwgL2FwaS9jaGF07Jy866GcIEdlbW1hIDTrpbwg7Zi47Lac7ZWY7JesIOuCmuyLnOyEsSDsl6zrtoDrpbwg7YyQ67OEXG4gKiBPcGVuQUkg7Zi47ZmYIOugiOydtOyWtOuKlCBHZW1tYSA07JeQ7IScIHJlc3BvbnNlX2Zvcm1hdOydhCDrrLTsi5ztlZjripQg6rK97Jqw6rCAIOyeiOyWtCDrhKTsnbTti7DruIwgQVBJIOyCrOyaqVxuICovXG5hc3luYyBmdW5jdGlvbiBjbGFzc2lmeUNsaWNrYmFpdCh0aXRsZSwgYm9keUV4Y2VycHQpIHtcbiAgY29uc3Qgc3lzdGVtUHJvbXB0ID0gYOuLueyLoOydgCDsl7DsmIgg64m07IqkIOq4sOyCrOydmCDrgprsi5zshLEg7KCc66qp7J2EIO2VhO2EsOunge2VmOqzoCDqtZDsoJXtlZjripQg7KCE66y4IOuJtOyKpCDtjrjsp5HsnpDsnoXri4jri6QuIOygnOqzteuQnCAn7JuQ67O4IOygnOuqqSfqs7wgJ+uzuOusuCDrsJzst4zrrLgo7JWeMyvrkqQyKSfsnYQg67aE7ISd7ZWY7JesIOyVhOuemCDqt5zsuZkg7KSRIO2VmOuCmOudvOuPhCDtlbTri7ntlZjrqbQgJ2lzX2NsaWNrYmFpdCfrpbwgdHJ1ZeuhnCDtjJDri6jtlZjqs6AgSlNPTuycvOuhnCDsnZHri7XtlZjshLjsmpQuXG4xLiDso7zslrQg7IOd6561IOuwjyDsmKTsnbgg7Jyg64+EOiDsoJzrqqnsl5DshJwg7J2Y64+E7KCB7Jy866GcIO2VteyLrCDso7zslrTrpbwg7IOd65617ZWY6rGw64KYIOuMgOuqheyCrChcIuq3uFwiLCBcIuq3uOuFgFwiIOuTsSnrpbwg7IKs7Jqp7ZWY7JesIO2PrOyepe2VnCDqsr3smrAuXG4yLiDsmIjriqUv7J6R7ZKIIOuCtOyaqeydhCDsi6TsoJwg7IKs6rG07Jy866GcIOychOyepTog7JiI64qlIOyYiOqzoO2OuCwg65Oc652866eIIOuMgOyCrCwgU05TIO2VtO2UhOuLneydhCDrp4jsuZgg7ZiE7Iuk7J2YIOyCrOyDne2ZnCDsiqTsupTrk6QsIOqysOuzhOyduCDqsoPsspjrn7wg66yY7IKs7ZWcIOqyveyasC5cbjMuIOqwkOygleyggSDqs7zsnqUg67CPIO2BtOumrSDsnKDrj4Q6IFwi6rK97JWFXCIsIFwi67Cc7Lm1XCIsIFwi7Lap6rKpXCIg65OxIOqwneq0gOyggSDsgqzsi6Tqs7wg66y06rSA7ZWY6rKMIOqwkOygleydhCDsnpDqt7ntlZjripQg6rK97JqwLlxuXG7rsJjrk5zsi5wg7JWE656YIOyKpO2CpOuniOydmCBKU09OIOyYpOu4jOygne2KuOunjCDstpzroKXtlZjshLjsmpQ6XG57XCJpc19jbGlja2JhaXRcIjogYm9vbGVhbiwgXCJyZWFzb25cIjogXCLsgqzsnKAg7ZWcIOusuOyepSAoZmFsc2XrqbQg67mIIOusuOyekOyXtClcIiwgXCJuZXdfdGl0bGVcIjogXCLqtZDsoJUg7KCc66qpIChmYWxzZeuptCDsm5Drs7gg7KCc66qpKVwifWA7XG5cbiAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goYCR7T0xMQU1BX1VSTH0vYXBpL2NoYXRgLCB7XG4gICAgbWV0aG9kOiAnUE9TVCcsXG4gICAgaGVhZGVyczogeyAnQ29udGVudC1UeXBlJzogJ2FwcGxpY2F0aW9uL2pzb24nIH0sXG4gICAgYm9keTogSlNPTi5zdHJpbmdpZnkoe1xuICAgICAgbW9kZWw6ICdnZW1tYTQnLFxuICAgICAgbWVzc2FnZXM6IFtcbiAgICAgICAgeyByb2xlOiAnc3lzdGVtJywgY29udGVudDogc3lzdGVtUHJvbXB0IH0sXG4gICAgICAgIHsgcm9sZTogJ3VzZXInLCBjb250ZW50OiBg7JuQ67O4IOygnOuqqTogJHt0aXRsZX1cXG5cXG7rs7jrrLgg67Cc7LeM66y4OlxcbiR7Ym9keUV4Y2VycHR9YCB9LFxuICAgICAgXSxcbiAgICAgIGZvcm1hdDogJ2pzb24nLFxuICAgICAgc3RyZWFtOiBmYWxzZSxcbiAgICAgIG9wdGlvbnM6IHsgdGVtcGVyYXR1cmU6IDAuMSwgbnVtX3ByZWRpY3Q6IDIwNDggfSxcbiAgICB9KSxcbiAgICAvLyDwn5S0IO2DgOyehOyVhOybgzogR2VtbWEgNCDquLDspIAg64uo7J28IOy2lOuhoCB+NDDstIjsnbTrr4DroZwgMTIw7LSI66GcIOyEpOyglVxuICAgIHNpZ25hbDogQWJvcnRTaWduYWwudGltZW91dCgxMjBfMDAwKSxcbiAgfSk7XG5cbiAgaWYgKCFyZXMub2spIHtcbiAgICBjb25zdCBlcnJUZXh0ID0gYXdhaXQgcmVzLnRleHQoKTtcbiAgICB0aHJvdyBuZXcgRXJyb3IoYE9sbGFtYSBBUEkg7Jik66WYICgke3Jlcy5zdGF0dXN9KTogJHtlcnJUZXh0fWApO1xuICB9XG5cbiAgY29uc3QgZGF0YSA9IGF3YWl0IHJlcy5qc29uKCk7XG4gIGNvbnN0IHJhdyA9IGRhdGEubWVzc2FnZT8uY29udGVudCA/PyAnJztcbiAgY29uc3QganNvbk1hdGNoID0gcmF3Lm1hdGNoKC9cXHtbXFxzXFxTXSpcXH0vKTtcbiAgaWYgKCFqc29uTWF0Y2gpIHRocm93IG5ldyBFcnJvcihgSlNPTiDtjIzsi7Eg7Iuk7YyoLiDsm5Dsi5wg7J2R64u1OiAke3Jhdy5zbGljZSgwLCAyMDApfWApO1xuXG4gIGNvbnN0IHBhcnNlZCA9IEpTT04ucGFyc2UoanNvbk1hdGNoWzBdKTtcblxuICAvLyBpc19jbGlja2JhaXQg7ZWE65OcIOyhtOyerCDshKDqsoDspp0g4oCUIOyXhuycvOuptCDsnqzsi5zrj4Qg66Gc7KeB7Jy866GcIOyghOuLrFxuICBpZiAoIXBhcnNlZCB8fCB0eXBlb2YgcGFyc2VkICE9PSAnb2JqZWN0JyB8fCAhKCdpc19jbGlja2JhaXQnIGluIHBhcnNlZCkpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoYOydkeuLteyXkCBpc19jbGlja2JhaXQg7ZWE65OcIOyXhuydjC4g7JuQ7IucIOydkeuLtTogJHtyYXcuc2xpY2UoMCwgMjAwKX1gKTtcbiAgfVxuXG4gIC8vIEJvb2xlYW4oXCJmYWxzZVwiKSA9PT0gdHJ1ZSDsmKTtjJDrs4Qg67Cp7KeAIOKAlCDrqoXsi5zsoIEg7LC46rCS66eMIHRydWXroZwg7LKY66asXG4gIGlmIChwYXJzZWQuaXNfY2xpY2tiYWl0ID09PSB0cnVlIHx8IHBhcnNlZC5pc19jbGlja2JhaXQgPT09IDEgfHwgcGFyc2VkLmlzX2NsaWNrYmFpdCA9PT0gJ3RydWUnKSB7XG4gICAgcGFyc2VkLmlzX2NsaWNrYmFpdCA9IHRydWU7XG4gIH0gZWxzZSB7XG4gICAgcGFyc2VkLmlzX2NsaWNrYmFpdCA9IGZhbHNlO1xuICB9XG5cbiAgcmV0dXJuIHBhcnNlZDtcbn1cblxuLyoqIOuLqOydvCBSU1Mg6riw7IKsIOyymOumrDog7LqQ7IucIOyhsO2ajCDihpIgKOuvuOyKpCDsi5wpIOyKpO2BrOuemO2VkSDihpIgTExNIO2MkOuzhCDihpIgREIg7KCA7J6lICovXG5hc3luYyBmdW5jdGlvbiBwcm9jZXNzQXJ0aWNsZShpdGVtKSB7XG4gIGNvbnN0IGxpbmsgICAgICA9IChpdGVtLmxpbmsgIHx8ICcnKS50cmltKCk7XG4gIGNvbnN0IHRpdGxlICAgICA9IChpdGVtLnRpdGxlIHx8ICcnKS50cmltKCk7XG5cbiAgLy8g8J+foSBsaW5rIOu5iOqwkiDsobDquLAg67CY7ZmYIOKAlCBsaW5rIOyXhuycvOuptCBoYXNoIOy2qeuPjCDrsI8g7Iqk7YGs656Y7ZWRIOu2iOqwgFxuICBpZiAoIWxpbmspIHtcbiAgICByZXR1cm4ge1xuICAgICAgbGlua19oYXNoOiAgICAgIGhhc2hVcmwodGl0bGUgfHwgU3RyaW5nKERhdGUubm93KCkpKSwgLy8g7KCc66qpIOq4sOuwmCDsnoTsi5wg7ZW07IucXG4gICAgICBvcmlnaW5hbF90aXRsZTogdGl0bGUgfHwgJ+ygnOuqqSDsl4bsnYwnLFxuICAgICAgbmV3X3RpdGxlOiAgICAgIHRpdGxlIHx8ICfsoJzrqqkg7JeG7J2MJyxcbiAgICAgIGlzX2NsaWNrYmFpdDogICBmYWxzZSxcbiAgICAgIHJlYXNvbjogICAgICAgICAn6riw7IKsIFVSTCDsl4bsnYwg4oCUIO2MkOuzhCDrtojqsIAnLFxuICAgICAgbGluazogICAgICAgICAgICcnLFxuICAgICAgc291cmNlOiAgICAgICAgICdlcnJvcicsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IGxpbmtIYXNoICA9IGhhc2hVcmwobGluayk7XG5cbiAgY29uc3QgeyBkYXRhOiBjYWNoZWQsIGVycm9yOiBjYWNoZUVycm9yIH0gPSBhd2FpdCBzdXBhYmFzZVxuICAgIC5mcm9tKCduZXdzX2ZpbHRlcnMnKVxuICAgIC5zZWxlY3QoJyonKVxuICAgIC5lcSgnbGlua19oYXNoJywgbGlua0hhc2gpXG4gICAgLm1heWJlU2luZ2xlKCk7XG5cbiAgaWYgKGNhY2hlRXJyb3IpIHtcbiAgICBjb25zb2xlLmVycm9yKCdb7LqQ7IucIOyhsO2ajCDsmKTrpZhdJywgY2FjaGVFcnJvci5tZXNzYWdlKTtcbiAgfVxuXG4gIGlmIChjYWNoZWQpIHtcbiAgICAvLyBsaW5r64qUIERC7JeQIOyggOyepeuQmOyngCDslYrsnLzrr4DroZwgUlNTIOyVhOydtO2FnOyXkOyEnCDsp4HsoJEg7LaU6rCAXG4gICAgcmV0dXJuIHsgLi4uY2FjaGVkLCBsaW5rLCBzb3VyY2U6ICdjYWNoZScgfTtcbiAgfVxuXG4gIGNvbnN0IGZ1bGxCb2R5ID0gYXdhaXQgc2NyYXBlQXJ0aWNsZUNvbnRlbnQobGluayk7XG5cbiAgaWYgKCFmdWxsQm9keSB8fCBmdWxsQm9keS5sZW5ndGggPCAzMCkge1xuICAgIC8vIOyKpO2BrOuemO2VkSDsi6TtjKg6IExMTSDtjJDrs4Qg67aI6rCA7J2066+A66GcIERCIOuvuOyggOyepSDtm4Qg7Jik66WYIOugiOy9lOuTnCDrsJjtmZhcbiAgICByZXR1cm4ge1xuICAgICAgbGlua19oYXNoOiAgICAgIGxpbmtIYXNoLFxuICAgICAgb3JpZ2luYWxfdGl0bGU6IHRpdGxlLFxuICAgICAgbmV3X3RpdGxlOiAgICAgIHRpdGxlLFxuICAgICAgaXNfY2xpY2tiYWl0OiAgIGZhbHNlLFxuICAgICAgcmVhc29uOiAgICAgICAgICfrs7jrrLgg7Iqk7YGs656Y7ZWRIOyLpO2MqOuhnCDtjJDrs4Qg67aI6rCAJyxcbiAgICAgIGxpbmssXG4gICAgICBzb3VyY2U6ICAgICAgICAgJ2Vycm9yJyxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgZXhjZXJwdCA9IGV4dHJhY3RLZXlTZWdtZW50cyhmdWxsQm9keSk7XG5cbiAgaWYgKGV4Y2VycHQubGVuZ3RoIDwgMjApIHtcbiAgICByZXR1cm4ge1xuICAgICAgbGlua19oYXNoOiAgICAgIGxpbmtIYXNoLFxuICAgICAgb3JpZ2luYWxfdGl0bGU6IHRpdGxlLFxuICAgICAgbmV3X3RpdGxlOiAgICAgIHRpdGxlLFxuICAgICAgaXNfY2xpY2tiYWl0OiAgIGZhbHNlLFxuICAgICAgcmVhc29uOiAgICAgICAgICfrs7jrrLgg67Cc7LeMIOyLpO2MqOuhnCDtjJDrs4Qg67aI6rCAJyxcbiAgICAgIGxpbmssXG4gICAgICBzb3VyY2U6ICAgICAgICAgJ2Vycm9yJyxcbiAgICB9O1xuICB9XG5cbiAgbGV0IGNsYXNzaWZpY2F0aW9uO1xuICBsZXQgbGFzdExsbUVycm9yO1xuXG4gIGZvciAobGV0IGF0dGVtcHQgPSAxOyBhdHRlbXB0IDw9IDI7IGF0dGVtcHQrKykge1xuICAgIHRyeSB7XG4gICAgICBjbGFzc2lmaWNhdGlvbiA9IGF3YWl0IGNsYXNzaWZ5Q2xpY2tiYWl0KHRpdGxlLCBleGNlcnB0KTtcbiAgICAgIGJyZWFrOyAvLyDshLHqs7Ug7IucIOujqO2UhCDsooXro4xcbiAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgIGxhc3RMbG1FcnJvciA9IGVycjtcbiAgICAgIGlmIChhdHRlbXB0IDwgMikge1xuICAgICAgICAvLyDwn5+iIDHtmowg7J6s7Iuc64+EOiDsnbzsi5zsoIEgSlNPTiDtjIzsi7Eg7Iuk7YyoIOuTsSDtnaHsiJhcbiAgICAgICAgY29uc29sZS53YXJuKGBbTExNIOyerOyLnOuPhCAke2F0dGVtcHR9LzJdIOygnOuqqTogXCIke3RpdGxlfVwiIHwg7IKs7JygOiAke2Vyci5tZXNzYWdlfWApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGlmICghY2xhc3NpZmljYXRpb24gfHwgdHlwZW9mIGNsYXNzaWZpY2F0aW9uLmlzX2NsaWNrYmFpdCAhPT0gJ2Jvb2xlYW4nKSB7XG4gICAgY29uc29sZS5lcnJvcihgW0xMTSDstZzsooUg7Iuk7YyoXSDsoJzrqqk6IFwiJHt0aXRsZX1cIiB8IOyYpOulmDogJHtsYXN0TGxtRXJyb3I/Lm1lc3NhZ2V9YCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGxpbmtfaGFzaDogICAgICBsaW5rSGFzaCxcbiAgICAgIG9yaWdpbmFsX3RpdGxlOiB0aXRsZSxcbiAgICAgIG5ld190aXRsZTogICAgICB0aXRsZSxcbiAgICAgIGlzX2NsaWNrYmFpdDogICBmYWxzZSxcbiAgICAgIHJlYXNvbjogICAgICAgICBgTExNIO2MkOuzhCDsi6TtjKggKDLtmowg7Iuc64+EKTogJHtsYXN0TGxtRXJyb3I/Lm1lc3NhZ2UgPz8gJ+yVjCDsiJgg7JeG64qUIOyYpOulmCd9YCxcbiAgICAgIGxpbmssXG4gICAgICBzb3VyY2U6ICAgICAgICAgJ2Vycm9yJyxcbiAgICB9O1xuICB9XG5cbiAgLy8gbGlua+uKlCBEQiDsu6zrn7zsnbQg7JeG7Jy866+A66GcIHVwc2VydCDrjIDsg4EgcmVjb3Jk7JeQ7IScIOygnOyZuFxuICBjb25zdCByZWNvcmQgPSB7XG4gICAgbGlua19oYXNoOiAgICAgIGxpbmtIYXNoLFxuICAgIG9yaWdpbmFsX3RpdGxlOiB0aXRsZSxcbiAgICBuZXdfdGl0bGU6ICAgICAgY2xhc3NpZmljYXRpb24ubmV3X3RpdGxlICB8fCB0aXRsZSxcbiAgICBpc19jbGlja2JhaXQ6ICAgY2xhc3NpZmljYXRpb24uaXNfY2xpY2tiYWl0ID8/IGZhbHNlLFxuICAgIHJlYXNvbjogICAgICAgICBjbGFzc2lmaWNhdGlvbi5yZWFzb24gICAgIHx8ICcnLFxuICB9O1xuXG4gIGNvbnN0IHsgZXJyb3I6IHVwc2VydEVycm9yIH0gPSBhd2FpdCBzdXBhYmFzZVxuICAgIC5mcm9tKCduZXdzX2ZpbHRlcnMnKVxuICAgIC51cHNlcnQocmVjb3JkLCB7IG9uQ29uZmxpY3Q6ICdsaW5rX2hhc2gnIH0pO1xuXG4gIGlmICh1cHNlcnRFcnJvcikge1xuICAgIC8vIERCIOyggOyepSDsi6TtjKjripQg7LmY66qF7KCBIOyYpOulmOqwgCDslYTri5gg4oCUIOuhnOq3uOunjCDrgqjquLDqs6Ag6rKw6rO864qUIOygleyDgSDrsJjtmZhcbiAgICBjb25zb2xlLmVycm9yKCdbREIg7KCA7J6lIOyYpOulmF0nLCB1cHNlcnRFcnJvci5tZXNzYWdlKTtcbiAgfVxuXG4gIHJldHVybiB7IC4uLnJlY29yZCwgbGluaywgc291cmNlOiAnbmV3JyB9O1xufVxuXG4vKiogR0VUIC9hcGkvbmV3cyDigJQgUlNTIO2MjOyLsSDtm4QgTUFYX0FSVElDTEVTIOqxtCDrgprsi5zshLEg7YyQ67OEIOqysOqzvOulvCBKU09OIOuwmO2ZmCAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIEdFVCgpIHtcbiAgdHJ5IHtcbiAgICBsZXQgZmVlZDtcbiAgICB0cnkge1xuICAgICAgZmVlZCA9IGF3YWl0IHJzc1BhcnNlci5wYXJzZVVSTChSU1NfVVJMKTtcbiAgICB9IGNhdGNoIChyc3NFcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW1JTUyDtjIzsi7Eg7Jik66WYXScsIHJzc0Vycm9yLm1lc3NhZ2UpO1xuICAgICAgcmV0dXJuIFJlc3BvbnNlLmpzb24oXG4gICAgICAgIHsgc3VjY2VzczogZmFsc2UsIGVycm9yOiBgUlNTIO2UvOuTnCDtjIzsi7Eg7Iuk7YyoOiAke3Jzc0Vycm9yLm1lc3NhZ2V9YCB9LFxuICAgICAgICB7IHN0YXR1czogNTAyIH0sXG4gICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IGFydGljbGVzID0gKGZlZWQuaXRlbXMgfHwgW10pLnNsaWNlKDAsIE1BWF9BUlRJQ0xFUyk7XG5cbiAgICBpZiAoYXJ0aWNsZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICByZXR1cm4gUmVzcG9uc2UuanNvbihcbiAgICAgICAgeyBzdWNjZXNzOiBmYWxzZSwgZXJyb3I6ICdSU1Mg7ZS865Oc7JeQIOq4sOyCrOqwgCDsl4bsirXri4jri6QuJyB9LFxuICAgICAgICB7IHN0YXR1czogNTAyIH0sXG4gICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc3VsdHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IGFydGljbGUgb2YgYXJ0aWNsZXMpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IHByb2Nlc3NBcnRpY2xlKGFydGljbGUpO1xuICAgICAgICByZXN1bHRzLnB1c2gocmVzdWx0KTtcbiAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICAgIC8vIPCflLQg6rK966GcIEM6IGxpbmtfaGFzaMK3bGluayDstpTqsIAg4oCUIFJlYWN0IGtleSDslYjsoJXshLEg67CPIOybkOusuCDrp4Htgawg67O07J6lXG4gICAgICAgIGNvbnNvbGUuZXJyb3IoYFvquLDsgqwg7LKY66asIOyYiOyZuF0gXCIke2FydGljbGUudGl0bGV9XCI6YCwgZXJyb3IubWVzc2FnZSk7XG4gICAgICAgIHJlc3VsdHMucHVzaCh7XG4gICAgICAgICAgbGlua19oYXNoOiAgICAgIGNyZWF0ZUhhc2goJ3NoYTI1NicpXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLnVwZGF0ZShhcnRpY2xlLmxpbmsgfHwgYXJ0aWNsZS50aXRsZSB8fCBTdHJpbmcoRGF0ZS5ub3coKSkpXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgLmRpZ2VzdCgnaGV4JyksXG4gICAgICAgICAgb3JpZ2luYWxfdGl0bGU6IGFydGljbGUudGl0bGUgfHwgJ+ygnOuqqSDsl4bsnYwnLFxuICAgICAgICAgIG5ld190aXRsZTogICAgICBhcnRpY2xlLnRpdGxlIHx8ICfsoJzrqqkg7JeG7J2MJyxcbiAgICAgICAgICBpc19jbGlja2JhaXQ6ICAgZmFsc2UsXG4gICAgICAgICAgcmVhc29uOiAgICAgICAgIGDsmIjquLDsuZgg7JWK7J2AIOyYpOulmDogJHtlcnJvci5tZXNzYWdlfWAsXG4gICAgICAgICAgbGluazogICAgICAgICAgIGFydGljbGUubGluayB8fCAnJyxcbiAgICAgICAgICBzb3VyY2U6ICAgICAgICAgJ2Vycm9yJyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbWV0YSA9IHtcbiAgICAgIHRvdGFsOiAgICAgcmVzdWx0cy5sZW5ndGgsXG4gICAgICBjYWNoZWQ6ICAgIHJlc3VsdHMuZmlsdGVyKChyKSA9PiByLnNvdXJjZSA9PT0gJ2NhY2hlJykubGVuZ3RoLFxuICAgICAgbmV3OiAgICAgICByZXN1bHRzLmZpbHRlcigocikgPT4gci5zb3VyY2UgPT09ICduZXcnKS5sZW5ndGgsXG4gICAgICBlcnJvcjogICAgIHJlc3VsdHMuZmlsdGVyKChyKSA9PiByLnNvdXJjZSA9PT0gJ2Vycm9yJykubGVuZ3RoLFxuICAgICAgY2xpY2tiYWl0OiByZXN1bHRzLmZpbHRlcigocikgPT4gci5pc19jbGlja2JhaXQgPT09IHRydWUpLmxlbmd0aCxcbiAgICB9O1xuXG4gICAgcmV0dXJuIFJlc3BvbnNlLmpzb24oeyBzdWNjZXNzOiB0cnVlLCBtZXRhLCBkYXRhOiByZXN1bHRzIH0pO1xuXG4gIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgY29uc29sZS5lcnJvcignW0dFVCDtlbjrk6Trn6wg7LmY66qF7KCBIOyYpOulmF0nLCBlcnJvcik7XG4gICAgcmV0dXJuIFJlc3BvbnNlLmpzb24oXG4gICAgICB7IHN1Y2Nlc3M6IGZhbHNlLCBlcnJvcjogZXJyb3IubWVzc2FnZSB9LFxuICAgICAgeyBzdGF0dXM6IDUwMCB9LFxuICAgICk7XG4gIH1cbn1cbiJdLCJuYW1lcyI6WyJjcmVhdGVDbGllbnQiLCJQYXJzZXIiLCJjaGVlcmlvIiwiY3JlYXRlSGFzaCIsImR5bmFtaWMiLCJSU1NfVVJMIiwiTUFYX0FSVElDTEVTIiwic3VwYWJhc2UiLCJwcm9jZXNzIiwiZW52IiwiTkVYVF9QVUJMSUNfU1VQQUJBU0VfVVJMIiwiU1VQQUJBU0VfU0VSVklDRV9ST0xFX0tFWSIsIk9MTEFNQV9VUkwiLCJPTExBTUFfQkFTRV9VUkwiLCJyZXBsYWNlIiwicnNzUGFyc2VyIiwiaGVhZGVycyIsImhhc2hVcmwiLCJ1cmwiLCJ1cGRhdGUiLCJkaWdlc3QiLCJzcGxpdFNlbnRlbmNlcyIsInRleHQiLCJub3JtYWxpemVkIiwidHJpbSIsInNlbnRlbmNlcyIsInNwbGl0IiwibWFwIiwicyIsImZpbHRlciIsImxlbmd0aCIsImV4dHJhY3RLZXlTZWdtZW50cyIsInNsaWNlIiwiZmlyc3QzIiwiam9pbiIsImxhc3QyIiwic2NyYXBlQXJ0aWNsZUNvbnRlbnQiLCJyZXNwb25zZSIsImZldGNoIiwiQWNjZXB0IiwiY2FjaGUiLCJzaWduYWwiLCJBYm9ydFNpZ25hbCIsInRpbWVvdXQiLCJvayIsIkVycm9yIiwic3RhdHVzIiwic3RhdHVzVGV4dCIsImh0bWwiLCIkIiwibG9hZCIsIkJPRFlfU0VMRUNUT1JTIiwiY29udGVudCIsInNlbGVjdG9yIiwiZWwiLCJmaW5kIiwicmVtb3ZlIiwiXyIsImdldCIsInQiLCJlcnJvciIsImNvbnNvbGUiLCJtZXNzYWdlIiwiY2xhc3NpZnlDbGlja2JhaXQiLCJ0aXRsZSIsImJvZHlFeGNlcnB0Iiwic3lzdGVtUHJvbXB0IiwicmVzIiwibWV0aG9kIiwiYm9keSIsIkpTT04iLCJzdHJpbmdpZnkiLCJtb2RlbCIsIm1lc3NhZ2VzIiwicm9sZSIsImZvcm1hdCIsInN0cmVhbSIsIm9wdGlvbnMiLCJ0ZW1wZXJhdHVyZSIsIm51bV9wcmVkaWN0IiwiZXJyVGV4dCIsImRhdGEiLCJqc29uIiwicmF3IiwianNvbk1hdGNoIiwibWF0Y2giLCJwYXJzZWQiLCJwYXJzZSIsImlzX2NsaWNrYmFpdCIsInByb2Nlc3NBcnRpY2xlIiwiaXRlbSIsImxpbmsiLCJsaW5rX2hhc2giLCJTdHJpbmciLCJEYXRlIiwibm93Iiwib3JpZ2luYWxfdGl0bGUiLCJuZXdfdGl0bGUiLCJyZWFzb24iLCJzb3VyY2UiLCJsaW5rSGFzaCIsImNhY2hlZCIsImNhY2hlRXJyb3IiLCJmcm9tIiwic2VsZWN0IiwiZXEiLCJtYXliZVNpbmdsZSIsImZ1bGxCb2R5IiwiZXhjZXJwdCIsImNsYXNzaWZpY2F0aW9uIiwibGFzdExsbUVycm9yIiwiYXR0ZW1wdCIsImVyciIsIndhcm4iLCJyZWNvcmQiLCJ1cHNlcnRFcnJvciIsInVwc2VydCIsIm9uQ29uZmxpY3QiLCJHRVQiLCJmZWVkIiwicGFyc2VVUkwiLCJyc3NFcnJvciIsIlJlc3BvbnNlIiwic3VjY2VzcyIsImFydGljbGVzIiwiaXRlbXMiLCJyZXN1bHRzIiwiYXJ0aWNsZSIsInJlc3VsdCIsInB1c2giLCJtZXRhIiwidG90YWwiLCJyIiwibmV3IiwiY2xpY2tiYWl0Il0sImlnbm9yZUxpc3QiOltdLCJzb3VyY2VSb290IjoiIn0=\n//# sourceURL=webpack-internal:///(rsc)/./app/api/news/route.js\n");

/***/ }),

/***/ "(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fnews%2Froute&page=%2Fapi%2Fnews%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fnews%2Froute.js&appDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!":
/*!******************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fnews%2Froute&page=%2Fapi%2Fnews%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fnews%2Froute.js&appDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D! ***!
  \******************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   patchFetch: () => (/* binding */ patchFetch),\n/* harmony export */   routeModule: () => (/* binding */ routeModule),\n/* harmony export */   serverHooks: () => (/* binding */ serverHooks),\n/* harmony export */   workAsyncStorage: () => (/* binding */ workAsyncStorage),\n/* harmony export */   workUnitAsyncStorage: () => (/* binding */ workUnitAsyncStorage)\n/* harmony export */ });\n/* harmony import */ var next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next/dist/server/route-modules/app-route/module.compiled */ \"(rsc)/./node_modules/next/dist/server/route-modules/app-route/module.compiled.js\");\n/* harmony import */ var next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__);\n/* harmony import */ var next_dist_server_route_kind__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! next/dist/server/route-kind */ \"(rsc)/./node_modules/next/dist/server/route-kind.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! next/dist/server/lib/patch-fetch */ \"(rsc)/./node_modules/next/dist/server/lib/patch-fetch.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__);\n/* harmony import */ var _Users_parkheejae_Desktop_app_api_news_route_js__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ./app/api/news/route.js */ \"(rsc)/./app/api/news/route.js\");\n\n\n\n\n// We inject the nextConfigOutput here so that we can use them in the route\n// module.\nconst nextConfigOutput = \"\"\nconst routeModule = new next_dist_server_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__.AppRouteRouteModule({\n    definition: {\n        kind: next_dist_server_route_kind__WEBPACK_IMPORTED_MODULE_1__.RouteKind.APP_ROUTE,\n        page: \"/api/news/route\",\n        pathname: \"/api/news\",\n        filename: \"route\",\n        bundlePath: \"app/api/news/route\"\n    },\n    resolvedPagePath: \"/Users/parkheejae/Desktop/무제 폴더/app/api/news/route.js\",\n    nextConfigOutput,\n    userland: _Users_parkheejae_Desktop_app_api_news_route_js__WEBPACK_IMPORTED_MODULE_3__\n});\n// Pull out the exports that we need to expose from the module. This should\n// be eliminated when we've moved the other routes to the new format. These\n// are used to hook into the route.\nconst { workAsyncStorage, workUnitAsyncStorage, serverHooks } = routeModule;\nfunction patchFetch() {\n    return (0,next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__.patchFetch)({\n        workAsyncStorage,\n        workUnitAsyncStorage\n    });\n}\n\n\n//# sourceMappingURL=app-route.js.map//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9ub2RlX21vZHVsZXMvbmV4dC9kaXN0L2J1aWxkL3dlYnBhY2svbG9hZGVycy9uZXh0LWFwcC1sb2FkZXIvaW5kZXguanM/bmFtZT1hcHAlMkZhcGklMkZuZXdzJTJGcm91dGUmcGFnZT0lMkZhcGklMkZuZXdzJTJGcm91dGUmYXBwUGF0aHM9JnBhZ2VQYXRoPXByaXZhdGUtbmV4dC1hcHAtZGlyJTJGYXBpJTJGbmV3cyUyRnJvdXRlLmpzJmFwcERpcj0lMkZVc2VycyUyRnBhcmtoZWVqYWUlMkZEZXNrdG9wJTJGJUUxJTg0JTg2JUUxJTg1JUFFJUUxJTg0JThDJUUxJTg1JUE2JTIwJUUxJTg0JTkxJUUxJTg1JUE5JUUxJTg2JUFGJUUxJTg0JTgzJUUxJTg1JUE1JTJGYXBwJnBhZ2VFeHRlbnNpb25zPXRzeCZwYWdlRXh0ZW5zaW9ucz10cyZwYWdlRXh0ZW5zaW9ucz1qc3gmcGFnZUV4dGVuc2lvbnM9anMmcm9vdERpcj0lMkZVc2VycyUyRnBhcmtoZWVqYWUlMkZEZXNrdG9wJTJGJUUxJTg0JTg2JUUxJTg1JUFFJUUxJTg0JThDJUUxJTg1JUE2JTIwJUUxJTg0JTkxJUUxJTg1JUE5JUUxJTg2JUFGJUUxJTg0JTgzJUUxJTg1JUE1JmlzRGV2PXRydWUmdHNjb25maWdQYXRoPXRzY29uZmlnLmpzb24mYmFzZVBhdGg9JmFzc2V0UHJlZml4PSZuZXh0Q29uZmlnT3V0cHV0PSZwcmVmZXJyZWRSZWdpb249Jm1pZGRsZXdhcmVDb25maWc9ZTMwJTNEISIsIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7OztBQUErRjtBQUN2QztBQUNxQjtBQUNVO0FBQ3ZGO0FBQ0E7QUFDQTtBQUNBLHdCQUF3Qix5R0FBbUI7QUFDM0M7QUFDQSxjQUFjLGtFQUFTO0FBQ3ZCO0FBQ0E7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ0E7QUFDQSxZQUFZO0FBQ1osQ0FBQztBQUNEO0FBQ0E7QUFDQTtBQUNBLFFBQVEsc0RBQXNEO0FBQzlEO0FBQ0EsV0FBVyw0RUFBVztBQUN0QjtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQzBGOztBQUUxRiIsInNvdXJjZXMiOlsiIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IEFwcFJvdXRlUm91dGVNb2R1bGUgfSBmcm9tIFwibmV4dC9kaXN0L3NlcnZlci9yb3V0ZS1tb2R1bGVzL2FwcC1yb3V0ZS9tb2R1bGUuY29tcGlsZWRcIjtcbmltcG9ydCB7IFJvdXRlS2luZCB9IGZyb20gXCJuZXh0L2Rpc3Qvc2VydmVyL3JvdXRlLWtpbmRcIjtcbmltcG9ydCB7IHBhdGNoRmV0Y2ggYXMgX3BhdGNoRmV0Y2ggfSBmcm9tIFwibmV4dC9kaXN0L3NlcnZlci9saWIvcGF0Y2gtZmV0Y2hcIjtcbmltcG9ydCAqIGFzIHVzZXJsYW5kIGZyb20gXCIvVXNlcnMvcGFya2hlZWphZS9EZXNrdG9wL+GEhuGFruGEjOGFpiDhhJHhhanhhq/hhIPhhaUvYXBwL2FwaS9uZXdzL3JvdXRlLmpzXCI7XG4vLyBXZSBpbmplY3QgdGhlIG5leHRDb25maWdPdXRwdXQgaGVyZSBzbyB0aGF0IHdlIGNhbiB1c2UgdGhlbSBpbiB0aGUgcm91dGVcbi8vIG1vZHVsZS5cbmNvbnN0IG5leHRDb25maWdPdXRwdXQgPSBcIlwiXG5jb25zdCByb3V0ZU1vZHVsZSA9IG5ldyBBcHBSb3V0ZVJvdXRlTW9kdWxlKHtcbiAgICBkZWZpbml0aW9uOiB7XG4gICAgICAgIGtpbmQ6IFJvdXRlS2luZC5BUFBfUk9VVEUsXG4gICAgICAgIHBhZ2U6IFwiL2FwaS9uZXdzL3JvdXRlXCIsXG4gICAgICAgIHBhdGhuYW1lOiBcIi9hcGkvbmV3c1wiLFxuICAgICAgICBmaWxlbmFtZTogXCJyb3V0ZVwiLFxuICAgICAgICBidW5kbGVQYXRoOiBcImFwcC9hcGkvbmV3cy9yb3V0ZVwiXG4gICAgfSxcbiAgICByZXNvbHZlZFBhZ2VQYXRoOiBcIi9Vc2Vycy9wYXJraGVlamFlL0Rlc2t0b3Av4YSG4YWu4YSM4YWmIOGEkeGFqeGGr+GEg+GFpS9hcHAvYXBpL25ld3Mvcm91dGUuanNcIixcbiAgICBuZXh0Q29uZmlnT3V0cHV0LFxuICAgIHVzZXJsYW5kXG59KTtcbi8vIFB1bGwgb3V0IHRoZSBleHBvcnRzIHRoYXQgd2UgbmVlZCB0byBleHBvc2UgZnJvbSB0aGUgbW9kdWxlLiBUaGlzIHNob3VsZFxuLy8gYmUgZWxpbWluYXRlZCB3aGVuIHdlJ3ZlIG1vdmVkIHRoZSBvdGhlciByb3V0ZXMgdG8gdGhlIG5ldyBmb3JtYXQuIFRoZXNlXG4vLyBhcmUgdXNlZCB0byBob29rIGludG8gdGhlIHJvdXRlLlxuY29uc3QgeyB3b3JrQXN5bmNTdG9yYWdlLCB3b3JrVW5pdEFzeW5jU3RvcmFnZSwgc2VydmVySG9va3MgfSA9IHJvdXRlTW9kdWxlO1xuZnVuY3Rpb24gcGF0Y2hGZXRjaCgpIHtcbiAgICByZXR1cm4gX3BhdGNoRmV0Y2goe1xuICAgICAgICB3b3JrQXN5bmNTdG9yYWdlLFxuICAgICAgICB3b3JrVW5pdEFzeW5jU3RvcmFnZVxuICAgIH0pO1xufVxuZXhwb3J0IHsgcm91dGVNb2R1bGUsIHdvcmtBc3luY1N0b3JhZ2UsIHdvcmtVbml0QXN5bmNTdG9yYWdlLCBzZXJ2ZXJIb29rcywgcGF0Y2hGZXRjaCwgIH07XG5cbi8vIyBzb3VyY2VNYXBwaW5nVVJMPWFwcC1yb3V0ZS5qcy5tYXAiXSwibmFtZXMiOltdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fnews%2Froute&page=%2Fapi%2Fnews%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fnews%2Froute.js&appDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!\n");

/***/ }),

/***/ "(rsc)/./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true!":
/*!******************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true! ***!
  \******************************************************************************************************/
/***/ (() => {



/***/ }),

/***/ "(ssr)/./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true!":
/*!******************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-flight-client-entry-loader.js?server=true! ***!
  \******************************************************************************************************/
/***/ (() => {



/***/ }),

/***/ "../app-render/work-async-storage.external":
/*!*****************************************************************************!*\
  !*** external "next/dist/server/app-render/work-async-storage.external.js" ***!
  \*****************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/server/app-render/work-async-storage.external.js");

/***/ }),

/***/ "./work-unit-async-storage.external":
/*!**********************************************************************************!*\
  !*** external "next/dist/server/app-render/work-unit-async-storage.external.js" ***!
  \**********************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/server/app-render/work-unit-async-storage.external.js");

/***/ }),

/***/ "buffer":
/*!*************************!*\
  !*** external "buffer" ***!
  \*************************/
/***/ ((module) => {

"use strict";
module.exports = require("buffer");

/***/ }),

/***/ "crypto":
/*!*************************!*\
  !*** external "crypto" ***!
  \*************************/
/***/ ((module) => {

"use strict";
module.exports = require("crypto");

/***/ }),

/***/ "events":
/*!*************************!*\
  !*** external "events" ***!
  \*************************/
/***/ ((module) => {

"use strict";
module.exports = require("events");

/***/ }),

/***/ "http":
/*!***********************!*\
  !*** external "http" ***!
  \***********************/
/***/ ((module) => {

"use strict";
module.exports = require("http");

/***/ }),

/***/ "https":
/*!************************!*\
  !*** external "https" ***!
  \************************/
/***/ ((module) => {

"use strict";
module.exports = require("https");

/***/ }),

/***/ "next/dist/compiled/next-server/app-page.runtime.dev.js":
/*!*************************************************************************!*\
  !*** external "next/dist/compiled/next-server/app-page.runtime.dev.js" ***!
  \*************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/compiled/next-server/app-page.runtime.dev.js");

/***/ }),

/***/ "next/dist/compiled/next-server/app-route.runtime.dev.js":
/*!**************************************************************************!*\
  !*** external "next/dist/compiled/next-server/app-route.runtime.dev.js" ***!
  \**************************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/compiled/next-server/app-route.runtime.dev.js");

/***/ }),

/***/ "node:assert":
/*!******************************!*\
  !*** external "node:assert" ***!
  \******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:assert");

/***/ }),

/***/ "node:async_hooks":
/*!***********************************!*\
  !*** external "node:async_hooks" ***!
  \***********************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:async_hooks");

/***/ }),

/***/ "node:buffer":
/*!******************************!*\
  !*** external "node:buffer" ***!
  \******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:buffer");

/***/ }),

/***/ "node:console":
/*!*******************************!*\
  !*** external "node:console" ***!
  \*******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:console");

/***/ }),

/***/ "node:crypto":
/*!******************************!*\
  !*** external "node:crypto" ***!
  \******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:crypto");

/***/ }),

/***/ "node:diagnostics_channel":
/*!*******************************************!*\
  !*** external "node:diagnostics_channel" ***!
  \*******************************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:diagnostics_channel");

/***/ }),

/***/ "node:dns":
/*!***************************!*\
  !*** external "node:dns" ***!
  \***************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:dns");

/***/ }),

/***/ "node:events":
/*!******************************!*\
  !*** external "node:events" ***!
  \******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:events");

/***/ }),

/***/ "node:fs/promises":
/*!***********************************!*\
  !*** external "node:fs/promises" ***!
  \***********************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:fs/promises");

/***/ }),

/***/ "node:http":
/*!****************************!*\
  !*** external "node:http" ***!
  \****************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:http");

/***/ }),

/***/ "node:http2":
/*!*****************************!*\
  !*** external "node:http2" ***!
  \*****************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:http2");

/***/ }),

/***/ "node:net":
/*!***************************!*\
  !*** external "node:net" ***!
  \***************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:net");

/***/ }),

/***/ "node:path":
/*!****************************!*\
  !*** external "node:path" ***!
  \****************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:path");

/***/ }),

/***/ "node:perf_hooks":
/*!**********************************!*\
  !*** external "node:perf_hooks" ***!
  \**********************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:perf_hooks");

/***/ }),

/***/ "node:querystring":
/*!***********************************!*\
  !*** external "node:querystring" ***!
  \***********************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:querystring");

/***/ }),

/***/ "node:sqlite":
/*!******************************!*\
  !*** external "node:sqlite" ***!
  \******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:sqlite");

/***/ }),

/***/ "node:stream":
/*!******************************!*\
  !*** external "node:stream" ***!
  \******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:stream");

/***/ }),

/***/ "node:timers":
/*!******************************!*\
  !*** external "node:timers" ***!
  \******************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:timers");

/***/ }),

/***/ "node:tls":
/*!***************************!*\
  !*** external "node:tls" ***!
  \***************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:tls");

/***/ }),

/***/ "node:url":
/*!***************************!*\
  !*** external "node:url" ***!
  \***************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:url");

/***/ }),

/***/ "node:util":
/*!****************************!*\
  !*** external "node:util" ***!
  \****************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:util");

/***/ }),

/***/ "node:util/types":
/*!**********************************!*\
  !*** external "node:util/types" ***!
  \**********************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:util/types");

/***/ }),

/***/ "node:worker_threads":
/*!**************************************!*\
  !*** external "node:worker_threads" ***!
  \**************************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:worker_threads");

/***/ }),

/***/ "node:zlib":
/*!****************************!*\
  !*** external "node:zlib" ***!
  \****************************/
/***/ ((module) => {

"use strict";
module.exports = require("node:zlib");

/***/ }),

/***/ "stream":
/*!*************************!*\
  !*** external "stream" ***!
  \*************************/
/***/ ((module) => {

"use strict";
module.exports = require("stream");

/***/ }),

/***/ "string_decoder":
/*!*********************************!*\
  !*** external "string_decoder" ***!
  \*********************************/
/***/ ((module) => {

"use strict";
module.exports = require("string_decoder");

/***/ }),

/***/ "timers":
/*!*************************!*\
  !*** external "timers" ***!
  \*************************/
/***/ ((module) => {

"use strict";
module.exports = require("timers");

/***/ }),

/***/ "url":
/*!**********************!*\
  !*** external "url" ***!
  \**********************/
/***/ ((module) => {

"use strict";
module.exports = require("url");

/***/ })

};
;

// load runtime
var __webpack_require__ = require("../../../webpack-runtime.js");
__webpack_require__.C(exports);
var __webpack_exec__ = (moduleId) => (__webpack_require__(__webpack_require__.s = moduleId))
var __webpack_exports__ = __webpack_require__.X(0, ["vendor-chunks/next","vendor-chunks/undici","vendor-chunks/@supabase","vendor-chunks/xmlbuilder","vendor-chunks/iconv-lite","vendor-chunks/parse5","vendor-chunks/cheerio","vendor-chunks/rss-parser","vendor-chunks/css-select","vendor-chunks/htmlparser2","vendor-chunks/entities","vendor-chunks/domutils","vendor-chunks/xml2js","vendor-chunks/whatwg-mimetype","vendor-chunks/nth-check","vendor-chunks/cheerio-select","vendor-chunks/whatwg-encoding","vendor-chunks/encoding-sniffer","vendor-chunks/domhandler","vendor-chunks/dom-serializer","vendor-chunks/css-what","vendor-chunks/tslib","vendor-chunks/parse5-parser-stream","vendor-chunks/parse5-htmlparser2-tree-adapter","vendor-chunks/iceberg-js","vendor-chunks/domelementtype","vendor-chunks/sax","vendor-chunks/safer-buffer","vendor-chunks/boolbase"], () => (__webpack_exec__("(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader/index.js?name=app%2Fapi%2Fnews%2Froute&page=%2Fapi%2Fnews%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fnews%2Froute.js&appDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5%2Fapp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=%2FUsers%2Fparkheejae%2FDesktop%2F%E1%84%86%E1%85%AE%E1%84%8C%E1%85%A6%20%E1%84%91%E1%85%A9%E1%86%AF%E1%84%83%E1%85%A5&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!")));
module.exports = __webpack_exports__;

})();