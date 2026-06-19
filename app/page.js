'use client';

import { useState } from 'react';
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Database,
  Sparkles,
  Newspaper,
  TrendingUp,
  ShieldCheck,
  Zap,
  ExternalLink,
} from 'lucide-react';

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="h-5 bg-gray-200 rounded-full w-28"></div>
        <div className="h-4 bg-gray-200 rounded-full w-20"></div>
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 rounded-lg w-full"></div>
        <div className="h-4 bg-gray-200 rounded-lg w-5/6"></div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-5 bg-indigo-100 rounded-lg w-full"></div>
        <div className="h-5 bg-indigo-100 rounded-lg w-3/4"></div>
      </div>
    </div>
  );
}

function ReasonTooltip({ reason }) {
  return (
    <div className="group relative inline-flex items-center flex-shrink-0 ml-2 mt-0.5">
      <button
        type="button"
        className="flex items-center justify-center w-5 h-5 rounded-full
                   bg-indigo-100 text-indigo-500 hover:bg-indigo-200
                   transition-colors duration-150 cursor-default"
        aria-label="판별 근거 보기"
      >
        <HelpCircle size={12} strokeWidth={2.5} />
      </button>

      <div
        className="invisible group-hover:visible opacity-0 group-hover:opacity-100
                   absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5
                   w-80 bg-gray-900 text-white text-xs rounded-xl p-4
                   shadow-2xl transition-all duration-200 z-50 pointer-events-none
                   leading-relaxed"
      >
        <div className="flex items-center gap-1.5 mb-2">
          <AlertTriangle size={11} className="text-yellow-400 flex-shrink-0" />
          <span className="font-semibold text-yellow-300 tracking-wide uppercase text-[10px]">
            AI 판별 근거
          </span>
        </div>
        <p className="text-gray-200">{reason}</p>
        <div className="absolute top-full left-1/2 -translate-x-1/2
                        border-[6px] border-transparent border-t-gray-900">
        </div>
      </div>
    </div>
  );
}

function SourceBadge({ source }) {
  if (source === 'cache') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium
                       text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
        <Database size={9} />
        캐시
      </span>
    );
  }
  if (source === 'new') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium
                       text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
        <Sparkles size={9} />
        신규 분석
      </span>
    );
  }
  return null;
}

function ClickbaitCard({ item }) {
  return (
    <article
      className="group bg-white rounded-2xl border border-gray-100
                 shadow-sm hover:shadow-md transition-shadow duration-200
                 overflow-hidden"
    >
      {/* 상단 레드 액센트 바 */}
      <div className="h-0.5 bg-gradient-to-r from-red-400 to-orange-400" />

      <div className="p-5">
        {/* 배지 행 */}
        <div className="flex items-center justify-between mb-3.5">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold
                       text-red-600 bg-red-50 border border-red-100
                       px-2.5 py-1 rounded-full"
          >
            <AlertTriangle size={11} strokeWidth={2.5} />
            낚시성 감지
          </span>
          <SourceBadge source={item.source} />
        </div>

        {/* 원본 제목 (취소선 + 연회색) */}
        <p className="text-sm text-gray-400 line-through leading-relaxed mb-2.5">
          {item.original_title}
        </p>

        {/* AI 교정 제목 + 판별 근거 툴팁 */}
        <div className="flex items-start">
          <p className="font-bold text-indigo-700 leading-snug flex-1 text-[15px]">
            {item.new_title}
          </p>
          {item.reason && <ReasonTooltip reason={item.reason} />}
        </div>

        {/* 원문 링크 */}
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-3 text-xs text-gray-400
                       hover:text-indigo-500 transition-colors duration-150"
          >
            <ExternalLink size={11} />
            원문 보기
          </a>
        )}
      </div>
    </article>
  );
}

function NormalCard({ item }) {
  return (
    <article
      className="group bg-white rounded-2xl border border-gray-100
                 shadow-sm hover:shadow-md transition-shadow duration-200
                 overflow-hidden"
    >
      {/* 상단 그린 액센트 바 */}
      <div className="h-0.5 bg-gradient-to-r from-emerald-400 to-teal-400" />

      <div className="p-5">
        {/* 배지 행 */}
        <div className="flex items-center justify-between mb-3.5">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold
                       text-emerald-600 bg-emerald-50 border border-emerald-100
                       px-2.5 py-1 rounded-full"
          >
            <CheckCircle2 size={11} strokeWidth={2.5} />
            팩트 확인
          </span>
          <SourceBadge source={item.source} />
        </div>

        {/* 원본 제목 */}
        <p className="font-bold text-gray-900 leading-snug text-[15px]">
          {item.original_title}
        </p>

        {/* 원문 링크 */}
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-3 text-xs text-gray-400
                       hover:text-emerald-500 transition-colors duration-150"
          >
            <ExternalLink size={11} />
            원문 보기
          </a>
        )}
      </div>
    </article>
  );
}

function ErrorCard({ item }) {
  return (
    <article
      className="bg-white rounded-2xl border border-gray-100
                 shadow-sm overflow-hidden opacity-60"
    >
      <div className="h-0.5 bg-gray-200" />
      <div className="p-5">
        <div className="flex items-center justify-between mb-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-400
                           bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-full">
            <AlertTriangle size={10} strokeWidth={2} />
            처리 불가
          </span>
        </div>

        {/* 원본 제목 */}
        <p className="text-sm text-gray-400 leading-relaxed">{item.original_title}</p>

        {/* 🟢 실패 사유 표시 */}
        {item.reason && (
          <p className="mt-2 text-xs text-gray-300 leading-relaxed">{item.reason}</p>
        )}

        {/* 원문 링크 */}
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-3 text-xs text-gray-300
                       hover:text-gray-400 transition-colors duration-150"
          >
            <ExternalLink size={11} />
            원문 보기
          </a>
        )}
      </div>
    </article>
  );
}

function StatsBar({ meta }) {
  const stats = [
    { label: '전체', value: meta.total, color: 'text-gray-700' },
    { label: '캐시 히트', value: meta.cached, color: 'text-gray-500', icon: <Database size={11} /> },
    { label: '신규 분석', value: meta.new, color: 'text-emerald-600', icon: <Sparkles size={11} /> },
    { label: '낚시성', value: meta.clickbait, color: 'text-red-500', icon: <AlertTriangle size={11} /> },
  ];

  return (
    <div className="flex items-center gap-5">
      {stats.map((s, i) => (
        <div key={i} className="flex items-center gap-1.5 text-sm">
          {s.icon && <span className={s.color}>{s.icon}</span>}
          <span className="text-gray-400">{s.label}</span>
          <span className={`font-bold ${s.color}`}>{s.value}</span>
          <span className="text-gray-300 text-xs">건</span>
          {i < stats.length - 1 && (
            <span className="ml-3 text-gray-200 select-none">|</span>
          )}
        </div>
      ))}
    </div>
  );
}

function HeroBanner({ onFetch }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6">
        <Newspaper size={32} className="text-indigo-600" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">
        연예 뉴스를 있는 그대로 읽으세요
      </h2>
      <p className="text-gray-400 mb-8 max-w-md leading-relaxed">
        연합뉴스 연예 RSS의 최신 기사를 실시간으로 분석하여
        낚시성 제목을 AI가 팩트 기반으로 교정합니다.
      </p>
      <div className="flex items-center gap-6 text-sm text-gray-400 mb-10">
        <span className="flex items-center gap-1.5">
          <Zap size={14} className="text-amber-500" /> 온디맨드 실시간 분석
        </span>
        <span className="flex items-center gap-1.5">
          <Database size={14} className="text-blue-400" /> 중복 분석 없는 캐싱
        </span>
        <span className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-emerald-500" /> Gemma 4 판별
        </span>
      </div>
      <button
        onClick={onFetch}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl
                   bg-indigo-600 text-white font-semibold text-sm
                   hover:bg-indigo-700 transition-colors shadow-lg
                   shadow-indigo-200"
      >
        <RefreshCw size={16} />
        지금 분석 시작
      </button>
    </div>
  );
}

export default function Home() {
  const [result, setResult] = useState(null);   // { meta, data }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetched, setLastFetched] = useState(null);

  const fetchNews = async () => {
    setLoading(true);
    setError(null);
    setResult(null); // 재조회 시 이전 데이터 즉시 초기화
    try {
      const res = await fetch('/api/news');
      if (!res.ok) throw new Error(`서버 오류 (HTTP ${res.status})`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error || '알 수 없는 오류가 발생했습니다.');
      setResult({ meta: json.meta, data: json.data });
      setLastFetched(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const hasData = result?.data && result.data.length > 0;

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── 고정 헤더 ── */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-sm border-b border-gray-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-8 py-4 flex items-center justify-between">

          {/* 로고 + 타이틀 */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-200">
              <TrendingUp size={17} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900 leading-tight tracking-tight">
                연예 뉴스 낚시성 필터링 서비스
              </h1>
              <p className="text-[11px] text-gray-400 leading-none mt-0.5">
                연합뉴스 연예 · AI 실시간 판별 · 온디맨드 파이프라인
              </p>
            </div>
          </div>

          {/* 새로고침 버튼 */}
          <button
            onClick={fetchNews}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl
                       bg-indigo-600 text-white text-sm font-semibold
                       hover:bg-indigo-700 active:bg-indigo-800
                       disabled:opacity-50 disabled:cursor-not-allowed
                       transition-all duration-150 shadow-sm shadow-indigo-200"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.5}
              className={loading ? 'animate-spin' : ''}
            />
            {loading ? '분석 중...' : '새로고침'}
          </button>
        </div>
      </header>

      {/* ── 메인 콘텐츠 ── */}
      <main className="max-w-5xl mx-auto px-8 py-8">

        {/* 통계 바 + 마지막 업데이트 시각 */}
        {(hasData || loading) && (
          <div className="flex items-center justify-between mb-6 min-h-[24px]">
            {loading ? (
              <div className="h-4 bg-gray-200 rounded-full animate-pulse w-72" />
            ) : (
              result?.meta && <StatsBar meta={result.meta} />
            )}
            {lastFetched && !loading && (
              <span className="text-xs text-gray-400">
                업데이트: {lastFetched.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
          </div>
        )}

        {/* 오류 메시지 */}
        {error && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 mb-6 text-sm">
            <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-0.5">분석 중 오류가 발생했습니다</p>
              <p className="text-red-500 text-xs">{error}</p>
            </div>
          </div>
        )}

        {/* 스켈레톤 로딩 */}
        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* 뉴스 카드 목록 */}
        {!loading && hasData && (
          <div className="space-y-3">
            {result.data.map((item, i) => {
              if (item.source === 'error') return <ErrorCard key={item.link_hash || i} item={item} />;
              if (item.is_clickbait) return <ClickbaitCard key={item.link_hash || i} item={item} />;
              return <NormalCard key={item.link_hash || i} item={item} />;
            })}
          </div>
        )}

        {/* 초기 상태: 데이터 없고 로딩도 아닐 때 히어로 배너 */}
        {!loading && !hasData && !error && (
          <HeroBanner onFetch={fetchNews} />
        )}

        {/* 하단 여백 */}
        <div className="h-16" />
      </main>
    </div>
  );
}
