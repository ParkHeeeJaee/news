# 연예 뉴스 낚시성 필터 (Korean Entertainment News Clickbait Filter)

> Next.js(App Router) + Supabase + **Ollama Gemma 4** 기반 온디맨드 낚시성 판별 서비스  
> Tailwind CSS + Lucide React 기반 PC 전용 웹 UI  
> LLM은 로컬 Ollama에서 실행 — API 키 · 인터넷 연결 불필요

---

## 목차

1. [프롬프트 1 — 백엔드 API Route 생성](#프롬프트-1--백엔드-api-route-생성)
2. [프롬프트 2 — 프로젝트 실행](#프롬프트-2--프로젝트-실행)
3. [프롬프트 3 — 프론트엔드 UI 작성](#프롬프트-3--프론트엔드-ui-작성)
4. [프롬프트 4 — LLM 교체 (OpenAI → Google Gemini 시도)](#프롬프트-4--llm-교체-openai--google-gemini-시도)
5. [프롬프트 5 — LLM 교체 (Ollama Gemma 4 최종)](#프롬프트-5--llm-교체-ollama-gemma-4-최종)
6. [프롬프트 6 — 오류 처리 취약점 전수 점검](#프롬프트-6--오류-처리-취약점-전수-점검)
7. [프롬프트 7 — page.js 버그 수정](#프롬프트-7--pagejs-버그-수정)
8. [프롬프트 8 — 원문 링크 추가 및 테스트 범위 축소](#프롬프트-8--원문-링크-추가-및-테스트-범위-축소)
9. [프롬프트 9 — 코드 정합성 점검](#프롬프트-9--코드-정합성-점검)
10. [프롬프트 10 — 처리 불가 로직 점검 및 근본 원인 분석](#프롬프트-10--처리-불가-로직-점검-및-근본-원인-분석)
11. [프롬프트 11 — 코드 품질 점검](#프롬프트-11--코드-품질-점검)
12. [프롬프트 12 — Boolean 오판별 버그 수정](#프롬프트-12--boolean-오판별-버그-수정)
13. [최종 프로젝트 구조](#최종-프로젝트-구조)
14. [아키텍처 및 동작 흐름](#아키텍처-및-동작-흐름)
15. [UI 컴포넌트 구조](#ui-컴포넌트-구조)
16. [Supabase 설정](#supabase-설정)
17. [환경변수 설정](#환경변수-설정)
18. [실행 방법](#실행-방법)
19. [발생 이슈 및 해결](#발생-이슈-및-해결)
20. [성능 현황](#성능-현황)
21. [기술 스택](#기술-스택)
22. [회고](#회고)

---

## 프롬프트 1 — 백엔드 API Route 생성

### 요청 프롬프트

```
당신은 Next.js(App Router)와 Supabase를 활용한 웹 서비스 구축에 정통한 수석 테크니컬 아키텍트이자 개발자입니다.
아래의 [요구사항]과 [아키텍처 제약 조건]을 100% 반영하여, 별도의 외부 백엔드 없이 Next.js API Route 단 하나에서
모든 로직이 처리되는 완성된 '한글 기반 백엔드 소스 코드'와 'Supabase SQL 스크립트'를 작성해 주세요.

[1. 프로젝트 요구사항 및 제약 조건]
1. 온디맨드(On-Demand) 실행 구조
2. 비용 최적화 캐싱 전략: DB 먼저 조회 → 캐시 히트 시 LLM 호출 없이 즉시 반환
3. 텍스트 슬라이싱 최적화 (앞 3문장 + 뒤 2문장)
4. 1단계 MVP 단일 단계 완성: 단일 파일 Next.js API Route

[2. 필수 기술 스택]
- Framework: Next.js (App Router)
- RSS Parser: rss-parser
- Web Scraper: cheerio (연합뉴스 연예 RSS: https://www.yna.co.kr/rss/entertainment.xml)
- Database: @supabase/supabase-js
- LLM API: openai (모델: gpt-4o-mini)

[4. LLM 내장용 시스템 프롬프트 (한글)]
낚시성 판별 기준:
  1. 주어 생략 및 오인 유도
  2. 예능/작품 내용을 실제 사건으로 위장
  3. "경악", "발칵", "충격" 등 감정적 과장 및 클릭 유도
```

### 결과 — 생성된 파일

#### `supabase_ddl.sql`

- `news_filters` 테이블 DDL 완성 생성
- PK(`link_hash`) + 3개 인덱스 설정
- Row Level Security(RLS) 활성화 및 `service_role` 전용 정책 적용

#### `app/api/news/route.js` 구현 항목

| 구현 항목 | 내용 |
|---|---|
| RSS 파싱 | `rss-parser` → 연합뉴스 연예 RSS 최신 MAX_ARTICLES 건 슬라이싱 |
| URL 해시 | Node.js `crypto.createHash('sha256')` → 64자리 link_hash 생성 |
| 캐시 조회 | `supabase.from('news_filters').select('*').eq('link_hash', ...).maybeSingle()` |
| 본문 스크래핑 | `cheerio` 4개 선택자 우선순위 + p태그 폴백 |
| 문장 추출 | 1차 `\n` 기준, 2차 `.!?` lookbehind 정규식 → 앞 3문장 + 뒤 2문장 |
| DB 저장 | `upsert({ onConflict: 'link_hash' })` — 동시 요청 경쟁 조건 방지 |

---

## 프롬프트 2 — 프로젝트 실행

### 요청 프롬프트

```
실행
```

### 결과 — 실행 과정

#### 발생 이슈 및 해결

| 번호 | 이슈 | 원인 | 해결 |
|---|---|---|---|
| 1 | Turbopack 한글 경로 오류 | `무제 폴더`의 한글이 Rust 기반 Turbopack에서 멀티바이트 경계 계산 오류 유발 | Next.js 16 → **15.3.4** 다운그레이드 (webpack 기본) |
| 2 | CVE-2025-66478 보안 취약점 | `next@15.3.3`에 알려진 취약점 존재 | `npm install next@15.3.4` 패치 버전 적용 |
| 3 | PostCSS moderate 취약점 잔존 | `postcss <8.5.10` CSS stringify XSS | `--force` 시 Next.js 9.x 강제 다운그레이드 필요 → MVP 환경에서 허용 수준 유지 |

---

## 프롬프트 3 — 프론트엔드 UI 작성

### 요청 프롬프트

```
PC 전용 UI를 Next.js(App Router), Tailwind CSS, Lucide-react로 작성해주세요.

- 고정 헤더: 서비스 타이틀 + 새로고침 버튼 (로딩 중 animate-spin)
- 낚시 기사: 원본 제목 line-through + 교정 제목 Indigo + hover 툴팁
- 정상 기사: 검은색 굵은 제목 + 팩트 확인 배지
- 스켈레톤 로딩, 출처 배지(캐시/신규), 통계 바
```

### 결과 — 생성 파일 및 컴포넌트

| 파일 | 내용 |
|---|---|
| `tailwind.config.js` | `content: ['./app/**/*.{js,ts,jsx,tsx,mdx}']` |
| `app/globals.css` | `@tailwind base/components/utilities` |
| `app/layout.js` | `globals.css` import, `antialiased` 클래스 |
| `app/page.js` | 완성형 UI 컴포넌트 전체 |

| 컴포넌트 | 역할 |
|---|---|
| `SkeletonCard` | `animate-pulse` 로딩 스켈레톤 (8개 반복) |
| `ReasonTooltip` | `group-hover:visible` 말풍선 — 판별 근거 표시 |
| `SourceBadge` | 캐시 / 신규 분석 출처 배지 |
| `ClickbaitCard` | 레드 그라데이션 바, 취소선 원본 제목, Indigo 교정 제목 + 툴팁 |
| `NormalCard` | 그린 그라데이션 바, 검은색 굵은 원본 제목, 팩트 확인 배지 |
| `ErrorCard` | 처리 불가 기사 (`opacity-60` 흐림 처리) |
| `StatsBar` | 전체 / 캐시 / 신규 / 낚시성 건수 집계 표시 |
| `HeroBanner` | 초기 상태 서비스 소개 + 분석 시작 버튼 |

---

## 프롬프트 4 — LLM 교체 (OpenAI → Google Gemini 시도)

### 배경

초기 설정된 OpenAI API 키가 `AQ.` 접두사 형식으로 `sk-` 형식이 아닌 Google AI Studio 키였음이 확인됨.

### 요청 프롬프트

```
api key를 입력했는데도 불구하고 처리불가라고 작성됨 이유가 뭐야?
openai key가 아닌 구글 스튜디오 api key를 사용할 수 있게 세팅해줘.
순차 처리로 변경해줘.
```

### 결과 — 변경 사항

| 항목 | 변경 전 | 변경 후 |
|---|---|---|
| LLM SDK | `openai` 패키지 | `@google/genai` 패키지 |
| 모델 | `gpt-4o-mini` | `gemini-2.0-flash` |
| 환경변수 | `OPENAI_API_KEY` | `GOOGLE_API_KEY` |
| 처리 방식 | `Promise.allSettled` (병렬) | `for...of` (순차) |
| JSON 강제 | `response_format: json_object` | `responseMimeType: 'application/json'` |

### 발생 이슈

| 이슈 | 오류 메시지 | 원인 | 결과 |
|---|---|---|---|
| 1차 키 — Rate Limit | `429 RESOURCE_EXHAUSTED` | 무료 티어 분당 15회 제한, 병렬 15건 동시 호출 | 순차 처리로 변경하여 해결 |
| 2차 키 — 크레딧 소진 | `429 Your prepayment credits are depleted` | Google AI Studio 선불 크레딧 잔액 없음 | Ollama 로컬 LLM으로 전환 결정 |

---

## 프롬프트 5 — LLM 교체 (Ollama Gemma 4 최종)

### 요청 프롬프트

```
ollama를 사용한 로컬 llm을 사용하게 바꿀 수 있는지 답변해줘.
Gemma 4 를 사용할 예정이야. 해당 모델에 맞춰 변경해줘.
http://localhost:11434 로 요청하는지 확인할 것.
```

### 결과 — 변경 사항

| 항목 | 변경 전 | 변경 후 |
|---|---|---|
| LLM SDK | `@google/genai` | 없음 (Node.js 내장 `fetch` 직접 사용) |
| 모델 | `gemini-2.0-flash` | `gemma4` (Ollama 로컬) |
| API 엔드포인트 | Google AI Studio Cloud | `http://localhost:11434/api/chat` |
| API 키 | `GOOGLE_API_KEY` 필수 | **불필요** |
| JSON 강제 | `responseMimeType` | Ollama 네이티브 `format: "json"` |
| 비용 | 크레딧 소진 시 유료 | **완전 무료** |
| 인터넷 연결 | 필수 | **불필요** |

#### Ollama 네이티브 API 선택 이유

OpenAI 호환 레이어(`/v1/chat/completions`)의 `response_format: json_object`가 Gemma 4에서 간헐적으로 무시되어 JSON 파싱 오류가 발생함.  
Ollama 네이티브 `/api/chat` 엔드포인트의 `format: "json"` 옵션을 사용하면 JSON 출력이 하드웨어 수준에서 강제되어 파싱 안정성 확보.

#### localhost:11434 연결 확인 결과

```bash
lsof -i :11434  # API 호출 중 실시간 확인
# → 127.0.0.1:xxxxx → 127.0.0.1:11434  ESTABLISHED
```

```bash
curl http://localhost:11434/api/ps
# → {"models":[{"name":"gemma4:latest","parameter_size":"8.0B","quantization_level":"Q4_K_M",...}]}
```

#### 렌더링 10분 지연 원인 분석

```
프롬프트: "화면에 렌더링되기까지 10분 이상이 소요되는 중이야. 원인을 파악해줘."
```

| 측정 항목 | 결과 |
|---|---|
| Gemma 4 (8B) 단일 호출 소요 시간 | **38.8초** |
| MAX_ARTICLES | 15건 (당시) |
| 처리 방식 | 순차 |
| 총 예상 소요 시간 | 15 × 38.8초 = **약 9.7분** |

> RSS 피드 자체는 120건이지만 `MAX_ARTICLES = 15`로 제한 중.  
> Gemma 4 8B 모델의 추론 속도가 근본 원인.

스트리밍 방식(C안) 시도 후 사용자 요청으로 **수정 취소**, 현재 순차 처리 방식 유지 중.

---

## 프롬프트 6 — 오류 처리 취약점 전수 점검

### 요청 프롬프트

```
처리불가 로직을 점검할 것. 
취약점과 보완점 또한 같이 제시할 것.
```

### 결과 — 수정 사항 (route.js 7개 항목)

| 위치 | 항목 | 수정 전 | 수정 후 |
|---|---|---|---|
| `processArticle` | link 미존재 조기 반환 | 없음 | `!link` 시 즉시 error 레코드 반환 |
| `processArticle` 캐시 히트 | `link` 필드 누락 | `{ ...cached, source: 'cache' }` | `{ ...cached, link, source: 'cache' }` |
| `processArticle` 스크래핑 실패 | `link` 필드 누락 | 반환 객체에 link 없음 | `link` 포함 |
| `processArticle` LLM 실패 | `link` 필드 누락 | 반환 객체에 link 없음 | `link` 포함 |
| `classifyClickbait` | LLM 재시도 | 1회 시도 후 실패 | 최대 2회 재시도 |
| `classifyClickbait` | is_clickbait 타입 | 문자열 그대로 | `Boolean()` 강제 변환 |
| GET handler catch | link_hash / link 누락 | 없음 | `createHash`로 link_hash 생성, `link: ''` 포함 |

### 추가 — 타임아웃 설정

| 함수 | 추가된 타임아웃 |
|---|---|
| `scrapeArticleContent` | `AbortSignal.timeout(10_000)` (10초) |
| `classifyClickbait` | `AbortSignal.timeout(120_000)` (2분) |

---

## 프롬프트 7 — page.js 버그 수정

### 요청 프롬프트

```
page.js에 문제점이 몇가지 있다고 판단됨.
337 주석에는 자동 로드 없이 사용자 트리거라고 되어 있지만, 355에서는 fetchNews()를 호출하고 있어.
그렇다면 분석 시작 버튼이 보이지 않을 것 같아.
추가적으로 해당 코드가 필요한지도 의문이야.
311 gpt판별이라는 주석도 필요 없어.
342 이전 데이터를 지우지 않는 구조처럼 보여.
```

### 결과 — 수정 사항

| 항목 | 수정 전 | 수정 후 |
|---|---|---|
| `useEffect` 자동 호출 | 마운트 시 `fetchNews()` 자동 실행 → HeroBanner 미표시 | `useEffect` + 자동 호출 완전 제거 |
| `useEffect` import | `import { useState, useEffect, useCallback }` | `import { useState, useCallback }` |
| 주석 (gpt판별) | `// gpt-4o-mini 판별` | 제거 |
| 재조회 시 이전 데이터 | 이전 결과가 화면에 남은 채 로딩 시작 | `fetchNews` 시작부에 `setResult(null)` 추가 |
| HeroBanner 문구 | `gpt-4o-mini 판별` | `Gemma 4 판별` |

---

## 프롬프트 8 — 원문 링크 추가 및 테스트 범위 축소

### 요청 프롬프트

```
원문 링크만 추가하도록 한 후, 15개가 아닌 3개만 확인하도록 코드를 변경하도록해.
해당 수정의 이유는 내가 사용하는 로컬 모델의 속도와 함께 해당 페이지가 제대로 작동함을 확인하기 위함임.
```

### 결과 — 수정 사항

| 항목 | 수정 전 | 수정 후 |
|---|---|---|
| `MAX_ARTICLES` | `15` | `3` (테스트 모드) |
| ClickbaitCard | 원문 링크 없음 | `ExternalLink` 아이콘 + "원문 보기" anchor (`hover:text-indigo-500`) |
| NormalCard | 원문 링크 없음 | `ExternalLink` 아이콘 + "원문 보기" anchor (`hover:text-emerald-500`) |
| ErrorCard | 원문 링크 없음 | `AlertTriangle` 아이콘 + `item.reason` + "원문 보기" anchor |

> `MAX_ARTICLES = 3` 은 테스트 목적 설정입니다.  
> 정상 동작 확인 후 원하는 건수로 복원하세요.

---

## 프롬프트 9 — 코드 정합성 점검

### 요청 프롬프트

```
layout과 호환되지 않는 부분이 존재하게 된 것 같아. 간단한 변수 명 오류라고 생각되는데 점검해.
route 점검 후 몇가지 문제점을 발견했어.
24, 49 등 주석 불일치가 몇가지 존재함. openai 사용 안함. 이전 15건 분석에서 3건 분석으로 범위를 좁혔으나 주석은 반영되지 않음.
317에서 error를 확인하지 않는것 같음.
```

### 결과 — page.js 수정

| 항목 | 원인 | 수정 내용 |
|---|---|---|
| `ReferenceError: useEffect is not defined` | 편집 중간 상태에서 import 제거 후 호출부가 잠시 공존 → Fast Refresh 런타임 에러 | `useCallback` 래퍼 제거 및 `fetchNews`를 일반 `async` 함수로 단순화 |
| `useCallback` 불필요 | `useEffect` 삭제 후 의존성 안정화 목적 소멸 | import 및 래퍼(`}, []`) 제거 |

### 결과 — route.js 주석·오류 처리 수정

| 위치 | 수정 전 | 수정 후 |
|---|---|---|
| 8행 주석 | `최신 15건` | `최신 MAX_ARTICLES 건` |
| 17행 주석 | `http://localhost:11434/v1` | `http://localhost:11434` |
| 25행 주석 | `npm install ... openai` | `openai` 제거 |
| 317행 | `const { data: cached }` — error 미수신 | `const { data: cached, error: cacheError }` + 오류 로그 출력 |
| 420·444행 주석 | `최신 15건` | `MAX_ARTICLES 건` |

---

## 프롬프트 10 — 처리 불가 로직 점검 및 근본 원인 분석

### 요청 프롬프트

```
처리 불가 로직에 문제가 있다고 판단.
route.js 375에서 파싱, 호출 실패시 판별 처리 불가 판단 로직에 문제가 있음.
빈 값을 반환하는 것 같음. 해당 로직 점검한 후 문제점과 개선 사항을 알려줘.
해당 문제가 현재 첫번째 항목만 팩트 확인이 가능한 것과 관련이 있을까?
분석 시작 (API 직접 호출로 로그 수집)
해당 버그 수정 후 회고를 위한 readme.md를 정리해줘.
```

### 발견된 문제 A — 분류 검증 로직 3개 (route.js)

| # | 위치 | 문제 | 영향 |
|---|---|---|---|
| 1 | `classifyClickbait` — `JSON.parse` 이후 | `is_clickbait` 필드 존재 여부 미검증. 필드 누락 시 `Boolean(undefined) = false`로 무시 | 오판별 데이터가 `source: 'new'`로 DB 저장 |
| 2 | `processArticle` line 375 | `!classification` 가드. 객체는 항상 truthy이므로 빈 객체 `{}` 통과 | 불완전한 분류 결과가 성공 처리됨 |
| 3 | `extractKeySegments` 이후 | `excerpt` 길이 검증 없음 | 의미 없는 발췌문이 LLM에 전달될 수 있음 |

### 발견된 문제 B — 근본 원인 (`num_predict: 512`)

API 직접 호출 및 로그 수집으로 확인한 실제 장애:

```
[LLM 재시도 1/2] JSON 파싱 실패. 원시 응답: 
[LLM 최종 실패] JSON 파싱 실패. 원시 응답: 
→ meta: { total: 3, error: 3, new: 0 }  — 전 기사 처리 불가
```

| 검증 | 결과 |
|---|---|
| Ollama 단순 요청 (`num_predict: 512`) | `content: ''`, `done_reason: length`, `eval_count: 512` |
| Ollama 실제 시스템 프롬프트 (`num_predict: 512`) | `content: ''`, `done_reason: length`, `eval_count: 512` |
| Ollama 실제 시스템 프롬프트 (`num_predict: 2048`) | 유효한 JSON 반환, `done_reason: stop`, `eval_count: 56` |

**원인**: Gemma 4는 `format: "json"` 모드에서 내부 추론에 토큰을 먼저 소모한 뒤 JSON을 출력함. `num_predict: 512` 한도에서 추론이 종료되기 전에 잘려 Ollama가 빈 문자열(`content: ''`) 반환. 실제 출력에 필요한 토큰은 56개에 불과하지만 추론 계산에 512개 이상이 소요됨.

**"첫 번째 기사만 팩트 확인" 원인**: 첫 기사 내용이 단순하고 짧을 경우 512 토큰 안에 추론이 완성될 수 있음. 이후 기사는 내용이 복잡해 실패. 문제 A(검증 버그)와는 무관한 독립된 원인.

### 결과 — 수정 사항

| 위치 | 수정 전 | 수정 후 |
|---|---|---|
| `classifyClickbait` — `JSON.parse` 이후 | 필드 검증 없음 | `'is_clickbait' in parsed` 선검증, 없으면 throw |
| `processArticle` line 375 | `if (!classification)` | `if (!classification \|\| typeof classification.is_clickbait !== 'boolean')` |
| `processArticle` — excerpt 이후 | 길이 검증 없음 | `excerpt.length < 20` 시 error 레코드 반환 |
| `classifyClickbait` — `options` | `num_predict: 512` | `num_predict: 2048` |

---

## 프롬프트 11 — 코드 품질 점검

### 요청 프롬프트

```
전체적인 코드 품질 수정을 위한 점검을 진행해줘.
불필요한 주석 등은 바로 삭제해도 좋아.
다만 코드의 경우 나에게 알려만 주고 절대 수정하지는 마.
그리고 해당 내용을 test.md 경로에 작성해줘.
```

### 결과 — 삭제된 주석 (총 29개)

**route.js (17개)**

| 항목 | 삭제 이유 |
|---|---|
| 26행짜리 파일 헤더 JSDoc | 패키지 설치·환경변수·실행 방법 — readme.md에 이미 존재 |
| 섹션 구분자 7개 (`// ===`) | 함수명·변수명으로 자명 |
| processArticle 단계 구분자 5개 (`// ──`) | 코드 실행 흐름으로 자명 |
| GET 핸들러 단계 주석 3개 (`// ── 1.`) | 동일 이유 |
| 자명한 슬라이스 주석 1개 | `.slice(0, MAX_ARTICLES)` 코드 자체로 자명 |
| 중복 주석 1개 | 408행 주석과 동일 내용 반복 |

**page.js (12개)**

| 항목 | 삭제 이유 |
|---|---|
| 섹션 구분자 9개 (`// ===`) | 함수명으로 자명 |
| 인라인 자명 주석 3개 | JSX 구조 자체로 명확 |

### 결과 — 보고된 코드 이슈 (미수정, test.md 참조)

| # | 위치 | 이슈 |
|---|---|---|
| 1 | route.js GET 루프 | 외부 try-catch — `processArticle`이 모든 에러를 내부 처리하므로 도달 불가 Dead Code |
| 2 | route.js line 413 | `?? false` — 이미 boolean 보장된 값에 불필요한 방어 표현 |
| 3 | page.js line 432 | 스켈레톤 8개 vs `MAX_ARTICLES = 3` 불일치 |
| 4 | route.js | 본문 길이 임계값 3곳 불일치 (50 / 30 / 20) |
| 5 | route.js line 143 | `text.slice(0, 1000)` magic number |
| 6 | page.js line 278 | StatsBar 구분선 인덱스 의존 |

---

## 프롬프트 12 — Boolean 오판별 버그 수정

### 요청 프롬프트

```
route.js 286의 boolean 판정에 대해 문제가 있다고 판단.
false도 true로 판정할 수 있을것 같은데 if문을 활용하는편이 좋지 않나?
```

### 문제 분석

`Boolean(parsed.is_clickbait)`은 JavaScript 표준 동작에 의해 **비어있지 않은 문자열**을 모두 `true`로 변환한다.

| 입력값 | `Boolean()` (수정 전) | if 비교 (수정 후) |
|---|---|---|
| `true` | `true` ✅ | `true` ✅ |
| `false` | `false` ✅ | `false` ✅ |
| `"true"` | `true` ✅ | `true` ✅ |
| `"false"` | **`true` ❌** | `false` ✅ |
| `1` | `true` ✅ | `true` ✅ |
| `0` | `false` ✅ | `false` ✅ |

Gemma 4가 `"false"` (문자열)를 반환할 경우 모든 기사가 낚시성으로 오판별되는 버그.

### 결과 — 수정 사항

```js
// 수정 전
parsed.is_clickbait = Boolean(parsed.is_clickbait);

// 수정 후
if (parsed.is_clickbait === true || parsed.is_clickbait === 1 || parsed.is_clickbait === 'true') {
  parsed.is_clickbait = true;
} else {
  parsed.is_clickbait = false;
}
```

---

## 최종 프로젝트 구조

```
무제 폴더/
├── app/
│   ├── globals.css          # Tailwind CSS 디렉티브
│   ├── layout.js            # App Router 루트 레이아웃
│   ├── page.js              # PC 전용 메인 UI
│   └── api/
│       └── news/
│           └── route.js     # 온디맨드 파이프라인 API Route
├── supabase_ddl.sql         # Supabase 테이블 DDL + 인덱스 + RLS
├── tailwind.config.js       # Tailwind CSS v3 설정
├── postcss.config.js        # PostCSS 설정
├── next.config.mjs          # Next.js 설정
├── package.json             # 의존성 목록
├── .env.local               # 환경변수 (gitignore 대상)
└── readme.md                # 이 파일
```

---

## 아키텍처 및 동작 흐름

```
브라우저 (PC 웹)
    │
    │  초기 진입: HeroBanner 표시 ("지금 분석 시작" 버튼)
    │  버튼 클릭 시 fetch('/api/news') 호출
    │  새로고침 버튼 클릭 시 재호출 (이전 데이터 즉시 초기화)
    ▼
┌────────────────────────────────────────────────┐
│            GET /api/news                       │
│  (app/api/news/route.js — 단일 파일 처리)       │
└────────────────────────────────────────────────┘
        │
        ▼
[1] rss-parser → 연합뉴스 연예 RSS 파싱
    (https://www.yna.co.kr/rss/entertainment.xml)
    최신 MAX_ARTICLES 건 슬라이싱 (현재 3건 — 테스트 모드)
        │
        ▼ for...of 순차 처리
[2] Supabase 캐시 조회
    .eq('link_hash', SHA256(url))
    → error 발생 시 콘솔 로그 후 계속 진행
        │
        ├── 캐시 히트 ──────────────────────────▶ { ...cached, link, source: 'cache' }
        │                                         (LLM 비용 0원, 즉시 반환)
        └── 캐시 미스
                │
                ▼
[3] cheerio → 기사 본문 HTML 스크래핑
    선택자: .article-txt → .yna-article-body → .story-news → p태그 폴백
    타임아웃: 10초 (AbortSignal.timeout)
                │
                ▼
[4] 앞 3문장 + 뒤 2문장 추출
    1차: \n 기준 분리 / 2차: .!? lookbehind 정규식
                │
                ▼
[5] Ollama Gemma 4 호출 (로컬 — 인터넷/API 키 불필요)
    POST http://localhost:11434/api/chat
    format: "json"  ← 하드웨어 수준 JSON 강제
    temperature: 0.1 / num_predict: 512
    타임아웃: 2분 (AbortSignal.timeout)
    실패 시 최대 2회 재시도
    → { is_clickbait: Boolean, reason, new_title }
                │
                ▼
[6] Supabase upsert
    onConflict: 'link_hash'
    → { ...record, link, source: 'new' }
        │
        ▼
JSON 응답 { success, meta: { total, cached, new, error, clickbait }, data[] }
        │
        ▼
브라우저 렌더링
    is_clickbait === true  → ClickbaitCard (레드 바, 취소선, Indigo 교정 제목, 툴팁, 원문 링크)
    is_clickbait === false → NormalCard    (그린 바, 검은 제목, 팩트 확인 배지, 원문 링크)
    source === 'error'     → ErrorCard    (흐림 처리, 사유 표시, 원문 링크)
```

---

## UI 컴포넌트 구조

```
Home (page.js)
├── <header> sticky 고정 헤더
│   ├── 로고(TrendingUp) + 서비스명 + 설명
│   └── 새로고침 버튼 (RefreshCw — 로딩 중 animate-spin)
│
└── <main> max-w-5xl mx-auto
    ├── StatsBar        전체 / 캐시 / 신규 / 낚시성 건수
    │
    ├── [로딩 중]
    │   └── SkeletonCard × 8   animate-pulse 스켈레톤
    │
    ├── [오류]
    │   └── 오류 배너          AlertTriangle 아이콘 + 메시지
    │
    ├── [데이터 있음]
    │   ├── ClickbaitCard     is_clickbait === true
    │   │   ├── 상단 레드 그라데이션 바 (h-0.5)
    │   │   ├── "낚시성 감지" 배지 (AlertTriangle)
    │   │   ├── SourceBadge   캐시 or 신규 분석
    │   │   ├── 원본 제목     line-through text-gray-400
    │   │   ├── 교정 제목     font-bold text-indigo-700
    │   │   ├── ReasonTooltip group-hover 말풍선
    │   │   └── "원문 보기"   ExternalLink 아이콘 + anchor
    │   │
    │   ├── NormalCard        is_clickbait === false
    │   │   ├── 상단 그린 그라데이션 바 (h-0.5)
    │   │   ├── "팩트 확인" 배지 (CheckCircle2)
    │   │   ├── SourceBadge   캐시 or 신규 분석
    │   │   ├── 원본 제목     font-bold text-gray-900
    │   │   └── "원문 보기"   ExternalLink 아이콘 + anchor
    │   │
    │   └── ErrorCard         source === 'error'
    │       ├── opacity-60 흐림 처리
    │       ├── AlertTriangle 아이콘 + 사유(reason) 텍스트
    │       └── "원문 보기"   ExternalLink 아이콘 + anchor
    │
    └── [초기 상태 — 데이터 없음]
        └── HeroBanner        서비스 소개 (Gemma 4 판별) + "지금 분석 시작" 버튼
```

---

## Supabase 설정

### SQL 실행 순서

1. Supabase 대시보드 → **SQL Editor** 진입
2. `supabase_ddl.sql` 전체 내용 붙여넣기 후 실행

### 테이블 스키마: `news_filters`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `link_hash` | TEXT (PK) | 기사 URL SHA-256 해시 (64자리) |
| `original_title` | TEXT | 원본 RSS 기사 제목 |
| `new_title` | TEXT | LLM 교정 제목 |
| `is_clickbait` | BOOLEAN | 낚시성 여부 |
| `reason` | TEXT | 판별 사유 한 문장 |
| `created_at` | TIMESTAMPTZ | 저장 시각 (UTC) |

### 인덱스

| 인덱스명 | 대상 컬럼 | 목적 |
|---|---|---|
| `idx_news_filters_link_hash` | `link_hash` | 캐시 조회 최적화 |
| `idx_news_filters_created_at` | `created_at DESC` | 최신 기사 정렬 최적화 |
| `idx_news_filters_is_clickbait` | `is_clickbait` | 낚시성 필터링 최적화 |

---

## 환경변수 설정

`.env.local` 현재 상태:

```env
# Supabase (실제 값 미입력 — 플레이스홀더 상태)
NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co
SUPABASE_SERVICE_ROLE_KEY=placeholder-service-role-key

# Ollama: API 키 불필요 (로컬 실행)
# 기본값 http://localhost:11434 을 사용하므로 아래 항목 생략 가능
# OLLAMA_BASE_URL=http://localhost:11434
```

| 키 | 위치 | 상태 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 대시보드 → Settings → API → Project URL | ⛔ 미입력 |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 대시보드 → Settings → API → service_role | ⛔ 미입력 |
| `OLLAMA_BASE_URL` | 선택 사항 (기본값 `http://localhost:11434` 자동 적용) | ✅ 불필요 |

---

## 실행 방법

```bash
# 1. Ollama 설치 (최초 1회)
brew install ollama

# 2. Gemma 4 모델 다운로드 (최초 1회, 약 5GB)
ollama pull gemma4

# 3. Ollama 서버 실행 (터미널 1 — 항상 유지)
ollama serve

# 4. .env.local에 Supabase 실제 키 입력
# 5. Supabase SQL Editor에서 supabase_ddl.sql 실행

# 6. 개발 서버 시작 (터미널 2)
npm run dev

# 7. 브라우저에서 확인
open http://localhost:3000
```

> Ollama 서버가 먼저 실행되어야 합니다. Next.js보다 Ollama를 먼저 켜두세요.

---

## 발생 이슈 및 해결

### 이슈 1 — Next.js 16 Turbopack × 한글 경로 오류

```
start byte index 13 is not a char boundary; it is inside 'ᅮ'
```

- **원인**: 프로젝트 폴더명 `무제 폴더`의 한글이 Rust 기반 Turbopack 청크 이름 생성 시 바이트 경계 오류 유발
- **해결**: Next.js 16 → **15.3.4** 다운그레이드 (15.x는 webpack이 기본 번들러)

### 이슈 2 — CVE-2025-66478

- **원인**: 초기 설치된 `next@15.3.3`에 알려진 보안 취약점 존재
- **해결**: `npm install next@15.3.4` 패치 버전 설치

### 이슈 3 — PostCSS moderate 취약점 잔존

- **현황**: `postcss <8.5.10` CSS stringify XSS (moderate)
- **판단**: `npm audit fix --force` 시 Next.js 9.x 강제 다운그레이드 → App Router 사용 불가 → MVP 환경에서 허용 수준 유지

### 이슈 4 — OpenAI API 키 오류 (401)

- **원인**: 설정된 키가 `AQ.` 접두사 형식 — OpenAI 키(`sk-`)가 아닌 Google AI Studio 키였음
- **해결**: LLM 스택을 `openai` → `@google/genai`(Gemini)로 전환

### 이슈 5 — Google Gemini 병렬 처리 Rate Limit (429)

```
429 RESOURCE_EXHAUSTED: Quota exceeded for quota metric 'generate_content_request_count'
```

- **원인**: 무료 티어 분당 15회 제한, 15건 병렬 동시 호출
- **해결**: `Promise.allSettled` → `for...of` 순차 처리로 변경

### 이슈 6 — Google Gemini 크레딧 소진 (429)

```
429 Your prepayment credits are depleted.
```

- **원인**: Google AI Studio 선불 크레딧 잔액 없음 (코드/키 문제 아님)
- **해결**: Ollama 로컬 LLM으로 전환 결정

### 이슈 7 — Ollama OpenAI 호환 레이어 JSON 파싱 불안정

```
[LLM 오류] JSON 형식 응답을 찾을 수 없습니다.
```

- **원인**: `/v1/chat/completions`의 `response_format: json_object`가 Gemma 4에서 간헐적으로 무시됨
- **해결**: OpenAI 호환 레이어 제거 → Ollama 네이티브 `/api/chat` + `format: "json"` 직접 호출

### 이슈 8 — 렌더링 10분 이상 소요

- **원인**: Gemma 4 8B 모델 단일 추론 38.8초 × 15건 순차 = **약 9.7분**
- **분석 근거**:
  - `time curl http://localhost:11434/api/chat ...` → `real 0m38.847s`
  - `MAX_ARTICLES = 15`, `for...of` 순차 처리
- **현황**: 스트리밍 방식(1건 완료 시 즉시 화면 표시) 시도 후 **사용자 요청으로 취소**  
  → `MAX_ARTICLES = 3`으로 임시 축소하여 동작 검증 중

### 이슈 9 — useEffect 자동 호출로 HeroBanner 미표시

- **원인**: 주석에는 "사용자 트리거"라고 명시되어 있었지만, `useEffect`가 마운트 시 `fetchNews()`를 자동 호출하여 HeroBanner가 표시될 틈 없이 로딩 상태로 전환됨
- **해결**: `useEffect` 및 자동 호출 완전 제거 → 버튼 클릭 시에만 fetch 실행

### 이슈 10 — ReferenceError: useEffect is not defined

```
⨯ ReferenceError: useEffect is not defined
⚠ Fast Refresh had to perform a full reload due to a runtime error.
```

- **원인**: 편집 중간 상태에서 `useEffect` import를 먼저 제거했으나 컴포넌트 본문의 `useEffect(...)` 호출이 잠시 공존 → Fast Refresh 런타임 에러 발생
- **해결**: `useCallback` 래퍼를 제거하고 `fetchNews`를 일반 `async` 함수로 단순화, 서버 재시작으로 캐시 클리어

### 이슈 11 — Supabase 캐시 조회 오류 미처리

- **원인**: `const { data: cached } = await supabase...` 형태로 `error`를 구조 분해하지 않아 Supabase 조회 실패 시 오류가 무시됨
- **해결**: `const { data: cached, error: cacheError }` 로 수정, `cacheError` 발생 시 콘솔 로그 후 계속 진행

### 이슈 12 — 분류 검증 로직 부재 (조용한 오판별)

- **원인**: `classifyClickbait`가 `is_clickbait` 필드 없는 객체를 반환해도 `!classification` 가드를 통과함. `Boolean(undefined) = false`로 무음 변환되어 오판별 결과가 `source: 'new'`로 DB에 저장됨
- **해결**:
  1. `JSON.parse` 직후 `'is_clickbait' in parsed` 선검증 — 없으면 즉시 throw → 재시도 로직 진입
  2. `!classification` → `!classification || typeof classification.is_clickbait !== 'boolean'`으로 가드 강화
  3. `excerpt.length < 20` 검증 추가

### 이슈 13 — `num_predict: 512` 로 인한 전 기사 처리 불가 (근본 원인)

```
[LLM 재시도 1/2] JSON 파싱 실패. 원시 응답: 
[LLM 최종 실패] JSON 파싱 실패. 원시 응답: 
→ done_reason: length | eval_count: 512 | content: ''
```

- **원인**: Gemma 4가 `format: "json"` 모드에서 JSON 출력 전 내부 추론에 토큰을 선소모함. `num_predict: 512` 한도에서 추론이 완료되기 전에 잘려 Ollama가 `content: ''` 반환. 실제 JSON 출력에 필요한 토큰은 56개이나 추론 계산 비용이 512개를 초과함
- **"첫 번째 기사만 팩트 확인" 연관성**: 첫 기사 내용이 단순할 경우 우연히 512 안에 추론 완성 → 성공. 이후 기사는 내용 복잡도로 인해 일관 실패
- **해결**: `num_predict: 512` → `num_predict: 2048` (실제 출력 토큰 56개 기준 충분한 여유)
- **확인 방법**: `done_reason: stop` 및 `eval_count < 200` 확인으로 정상 완료 판별 가능

### 이슈 14 — `Boolean("false") === true` 오판별

- **원인**: `Boolean(parsed.is_clickbait)`은 비어있지 않은 문자열을 모두 `true`로 변환. Gemma 4가 `is_clickbait: "false"` (문자열)를 반환할 경우 낚시성이 아닌 기사를 낚시성으로 오판별
- **해결**: `Boolean()` → 명시적 if 비교로 교체. `true`, `1`, `"true"` 값만 `true`로 처리하고 나머지(`false`, `"false"`, `0` 등)는 `false`로 처리

---

## 성능 현황

| 항목 | 현황 |
|---|---|
| 모델 | Gemma 4 8B (Q4_K_M, VRAM 3.2GB) |
| 단일 기사 처리 시간 | ~38.8초 |
| 전체 처리 시간 (3건 — 테스트) | **약 2분** |
| 전체 처리 시간 (15건 — 정상) | **약 9.7분** |
| 처리 방식 | 순차 (for...of) |
| Supabase 캐시 히트 시 | 즉시 반환 (LLM 호출 없음) |
| 캐시 적용 후 재조회 | 전 기사 캐시 히트 시 수 초 내 응답 |

> **캐시 적중률이 높아질수록 응답 속도가 빨라집니다.**  
> 첫 실행 후 동일 기사 재조회 시에는 LLM을 호출하지 않으므로 대기 시간이 거의 없습니다.  
> `MAX_ARTICLES = 3`은 테스트 설정이며, 정상 운영 시 원하는 건수로 복원하세요.

---

## 기술 스택

### 런타임 의존성

| 패키지 | 버전 | 역할 |
|---|---|---|
| `next` | ^15.3.4 | App Router 프레임워크 |
| `react` / `react-dom` | ^19.0.0 | UI 렌더링 |
| `rss-parser` | ^3.13.0 | RSS 피드 파싱 (XML → JS 객체) |
| `cheerio` | ^1.0.0 | HTML 파싱 및 본문 스크래핑 |
| `@supabase/supabase-js` | ^2.49.8 | DB 캐시 조회 및 저장 |
| `lucide-react` | ^1.21.0 | UI 아이콘 |

### 개발 의존성

| 패키지 | 버전 | 역할 |
|---|---|---|
| `tailwindcss` | ^3.4.19 | 유틸리티 CSS 프레임워크 |
| `postcss` | ^8.5.15 | CSS 후처리 |
| `autoprefixer` | ^10.5.0 | 벤더 프리픽스 자동 적용 |

### LLM 스택

| 항목 | 내용 |
|---|---|
| 실행 환경 | Ollama (로컬) |
| 모델 | `gemma4:latest` (Google, 8B 파라미터, Q4_K_M 양자화) |
| API 방식 | Ollama 네이티브 REST API (`/api/chat`) |
| JSON 강제 | `format: "json"` 옵션 |
| 출력 토큰 한도 | `num_predict: 2048` (내부 추론 포함 여유값) |
| API 키 | **불필요** |
| 인터넷 연결 | **불필요** |

### 실행 환경

| 항목 | 버전 |
|---|---|
| Node.js | v24.17.0 |
| npm | 11.13.0 |
| OS | macOS (darwin 23.6.0) |
| Ollama | 로컬 설치 (http://localhost:11434) |

---

## 회고

### 프로젝트 개요

Next.js App Router 단일 API Route에서 RSS 파싱 → HTML 스크래핑 → 로컬 LLM 판별 → Supabase 캐시까지 전 파이프라인을 구성한 MVP 프로젝트. Claude Code와의 대화형 개발로 초기 생성부터 디버깅까지 진행했다.

---

### 잘된 점

**1. 아키텍처 설계**  
단일 파일(`route.js`) 안에서 캐시 → 스크래핑 → LLM → DB 저장 순서를 명확히 유지했다. 각 단계를 독립 함수로 분리하여 오류 발생 위치를 격리하기 쉬웠다.

**2. 비용 최적화 전략**  
캐시 히트 시 LLM을 호출하지 않는 구조는 처음부터 올바르게 설계됐다. 동일 기사 재조회 시 수 초 내 응답이 가능하다.

**3. LLM 스택 선택**  
OpenAI → Google Gemini → Ollama 로컬 순으로 전환하며 각 스택의 한계를 실제로 체감했다. 최종적으로 API 키·비용·인터넷 없이 동작하는 구조를 완성했다.

**4. 오류 처리 체계화**  
초기에는 오류 처리가 부재했으나, 전수 점검을 통해 7개 취약점을 식별하고 단계적으로 보완했다. 각 반환 경로에 `link`, `link_hash`, `source` 필드를 일관되게 포함시켰다.

---

### 아쉬운 점

**1. num_predict 초기값 설정 실수**  
`num_predict: 512`는 Gemma 4의 내부 추론 비용을 고려하지 않은 값이었다. 결과적으로 모든 기사가 처리 불가 상태가 됐고, 원인 파악에 실제 API 호출 로그 수집이 필요했다. 초기 설계 시 모델별 추론 특성을 먼저 검증해야 했다.

**2. 검증 없는 빠른 구현**  
`!classification` 가드, `is_clickbait` 필드 선검증, `excerpt` 길이 검증 등 기본적인 방어 코드가 초기 구현에서 누락됐다. "동작하면 맞다"는 가정 아래 진행된 코드가 누적되면서 나중에 일괄 점검이 필요했다.

**3. 주석과 코드 불일치**  
`15건`, `openai`, `/v1` 등 변경된 내용이 주석에 반영되지 않아 코드 가독성이 저하됐다. 변경 시 주석을 함께 수정하는 습관이 필요하다.

**4. 스트리밍 미적용**  
기사당 ~40초 소요로 전체 3건에 약 2분이 걸린다. 스트리밍 방식을 적용하면 첫 기사 완료 즉시 화면에 표시할 수 있으나, 이번 세션에서는 사용자 요청으로 취소됐다.

---

### 핵심 교훈

| 교훈 | 내용 |
|---|---|
| 모델 파라미터 사전 검증 | `num_predict`, `temperature` 등은 실제 모델 호출로 먼저 검증한 뒤 코드에 반영해야 한다 |
| 오류 처리는 구현과 동시에 | 취약점 전수 점검을 사후에 하기보다 각 함수 작성 시 방어 코드를 함께 포함해야 한다 |
| 로그는 진단의 핵심 | 빈 응답 원인을 찾는 데 `done_reason`과 `eval_count` 로그가 결정적이었다. 상세 로그 확보 전략을 초기부터 수립해야 한다 |
| 주석은 코드와 함께 유지 | 구현이 바뀌면 주석도 즉시 바꾼다. 불일치 주석은 다음 개발자(또는 미래의 나)를 혼란시킨다 |

---

### 현재 상태 및 다음 단계

| 항목 | 상태 |
|---|---|
| Supabase 실제 키 연결 | ⛔ 미완료 (플레이스홀더) — 연결 후 캐시 기능 활성화 가능 |
| `MAX_ARTICLES` 복원 | ⛔ 현재 3 (테스트) — 정상 운영 시 원하는 수로 복원 |
| `supabase_ddl.sql` 실행 | ⛔ 미실행 — Supabase SQL Editor에서 실행 필요 |
| 스트리밍 구현 | 🔲 미적용 — 적용 시 UX 대폭 개선 가능 |
| 모바일 대응 | 🔲 미적용 — 현재 PC 전용 레이아웃 |
