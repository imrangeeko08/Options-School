'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faCalendarDays, faRotateRight, faSliders } from '@fortawesome/free-solid-svg-icons';
import { getOfferAnalyticsData } from '@/services';

const PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
];

const CHANNEL_STYLES = {
  'Organic Video': 'bg-rose-50 text-rose-700 ring-rose-200',
  Direct: 'bg-slate-100 text-slate-700 ring-slate-200',
  'Organic Search': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Referral: 'bg-sky-50 text-sky-700 ring-sky-200',
  'AI Assistant': 'bg-violet-50 text-violet-700 ring-violet-200',
  Affiliates: 'bg-amber-50 text-amber-700 ring-amber-200',
};

const TAB_META = {
  overview: {
    title: 'Offer Page Analytics',
    mobileTitle: 'Offer Analytics',
    subtitle: 'Executive summary of visits, CTA engagement, and checkout progression.',
  },
  'daily-comparison': {
    title: 'Daily Performance & Comparison',
    mobileTitle: 'Daily Performance',
    subtitle: 'Day-by-day breakdown with Yesterday vs Day Before comparison.',
  },
  'traffic-sources': {
    title: 'Traffic Sources & Navigation',
    mobileTitle: 'Traffic Sources',
    subtitle: 'Acquisition channels bringing visitors to the offer page and where they go next.',
  },
};

function fmtNum(val) {
  return Number(val || 0).toLocaleString('en-IN');
}

function fmtShortDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function fmtFullDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function fmtDelta(curr, prev) {
  const c = Number(curr || 0);
  const p = Number(prev || 0);
  if (p === 0) return c > 0 ? { text: '+100%', pos: true } : { text: '0%', pos: null };
  const pct = Math.round(((c - p) / p) * 100);
  if (pct === 0) return { text: '0%', pos: null };
  return { text: `${pct > 0 ? '+' : ''}${pct}%`, pos: pct > 0 };
}

function toYmd(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateRange(startDate, endDate) {
  if (!startDate || !endDate) return null;
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  const spanDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
  const prevEnd = new Date(startMs - 86_400_000);
  const prevStart = new Date(prevEnd.getTime() - (spanDays - 1) * 86_400_000);
  return {
    startDate: prevStart.toISOString().slice(0, 10),
    endDate: prevEnd.toISOString().slice(0, 10),
    spanDays,
  };
}

function KpiCard({ label, value, sub, barColor, badge, delta, className = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:shadow-[0_6px_20px_rgba(15,23,42,0.06)] sm:px-5 sm:py-4 ${className}`}>
      <div className={`absolute inset-x-0 top-0 h-[3px] ${barColor}`} />
      <div className="flex items-start justify-between gap-1.5 sm:items-center sm:gap-2">
        <span className="text-[10px] font-semibold uppercase leading-tight tracking-[0.06em] text-[#526974] sm:text-[11px] sm:tracking-[0.08em]">{label}</span>
        {badge && (
          <span className="shrink-0 rounded-full bg-[#e3f6ef] px-1.5 py-0.5 text-[10px] font-bold text-[#006e60] ring-1 ring-[#bce5d8] sm:px-2">
            {badge}
          </span>
        )}
        {delta && (
          <span
            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ring-1 sm:px-2 ${delta.pos === true
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              : delta.pos === false
                ? 'bg-rose-50 text-rose-700 ring-rose-200'
                : 'bg-slate-100 text-slate-600 ring-slate-200'
              }`}
          >
            {delta.text}
          </span>
        )}
      </div>
      <div className="mt-1.5 text-xl font-bold leading-none tracking-tight text-[#132c39] tabular-nums sm:mt-2 sm:text-[28px]">
        {value}
      </div>
      <p className="mt-1.5 text-[11px] font-medium leading-snug text-slate-500 sm:mt-2 sm:text-xs">{sub}</p>
    </div>
  );
}

function SkeletonBlock({ activeTab = 'overview' }) {
  const kpiCount = activeTab === 'traffic-sources' ? 4 : 5;
  return (
    <div className="space-y-5 animate-pulse">
      <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${kpiCount === 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-5'}`}>
        {Array.from({ length: kpiCount }, (_, i) => (
          <div key={i} className={`h-24 rounded-2xl border border-slate-200 bg-white p-4 sm:h-28 sm:p-5 ${kpiCount === 5 && i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}>
            <div className="h-3 w-20 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-28 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="h-72 rounded-2xl border border-slate-200 bg-white xl:col-span-7" />
        <div className="h-72 rounded-2xl border border-slate-200 bg-white xl:col-span-5" />
      </div>

      {activeTab === 'daily-comparison' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5">
          <div className="h-4 w-52 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-72 rounded bg-slate-100" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
                <div className="h-3.5 w-36 rounded bg-slate-200" />
                <div className="h-3.5 w-16 rounded bg-slate-100" />
                <div className="h-3.5 w-16 rounded bg-slate-100" />
                <div className="h-5 w-14 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OfferAnalyticsDashboard({ activeTab = 'overview' }) {
  const [preset, setPreset] = useState(activeTab === 'daily-comparison' ? 'yesterday' : '30d');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return toYmd(d);
  });
  const [customEnd, setCustomEnd] = useState(() => toYmd(new Date()));
  const [appliedRange, setAppliedRange] = useState({ startDate: '', endDate: '' });
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const [data, setData] = useState(null);
  const [prevData, setPrevData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredDay, setHoveredDay] = useState(null);
  const [pinnedDay, setPinnedDay] = useState(null);
  const activeDay = hoveredDay || pinnedDay;
  const [lastUpdated, setLastUpdated] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [sourceSearch, setSourceSearch] = useState('');
  const [sourcesPage, setSourcesPage] = useState(1);
  const [pagesPage, setPagesPage] = useState(1);
  const ANALYTICS_PAGE_SIZE = 10;

  const fmtCountdown = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const loadAnalytics = useCallback(async (selectedPreset, rangeOverride, refresh = false) => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page_path: '/option-school-offer',
        host: 'www.niftytrader.in',
      };

      if (selectedPreset === 'custom' && rangeOverride?.startDate && rangeOverride?.endDate) {
        params.startDate = rangeOverride.startDate;
        params.endDate = rangeOverride.endDate;
      } else {
        params.preset = selectedPreset === 'custom' ? '30d' : selectedPreset;
      }

      if (refresh) params.refresh = '1';

      const result = await getOfferAnalyticsData(params);
      if (!result?.status || !result?.data) {
        throw new Error(result?.message || 'Failed to load offer analytics');
      }
      setData(result.data);

      // Fetch exact matching previous period for the Comparison tab
      if (activeTab === 'daily-comparison' && result.data.start_date && result.data.end_date) {
        const prevRange = getPreviousDateRange(result.data.start_date, result.data.end_date);
        if (prevRange) {
          try {
            const prevParams = {
              page_path: '/option-school-offer',
              host: 'www.niftytrader.in',
              startDate: prevRange.startDate,
              endDate: prevRange.endDate,
            };
            if (refresh) prevParams.refresh = '1';
            const prevRes = await getOfferAnalyticsData(prevParams);
            setPrevData(prevRes?.status && prevRes?.data ? prevRes.data : null);
          } catch {
            setPrevData(null);
          }
        } else {
          setPrevData(null);
        }
      } else {
        setPrevData(null);
      }

      const meta = result.data.cache_meta;
      const fetchedTs = meta?.fetched_at || Date.now();
      const expiresTs = meta?.expires_at || fetchedTs + 600_000;
      setLastUpdated(
        new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(fetchedTs)),
      );
      setSecondsLeft(Math.max(0, Math.round((expiresTs - Date.now()) / 1000)));
    } catch (err) {
      setError(err?.message || 'Unable to load analytics right now.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (preset === 'custom') {
      if (appliedRange.startDate && appliedRange.endDate) {
        loadAnalytics('custom', appliedRange, false);
      }
    } else {
      loadAnalytics(preset, null, false);
    }
  }, [preset, appliedRange, loadAnalytics]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          loadAnalytics(preset, appliedRange, true);
          return 600;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [preset, appliedRange, loadAnalytics]);

  const handleApplyCustomDates = (e) => {
    e.preventDefault();
    if (!customStart || !customEnd) return;
    const startDate = customStart <= customEnd ? customStart : customEnd;
    const endDate = customStart <= customEnd ? customEnd : customStart;
    setPreset('custom');
    setAppliedRange({ startDate, endDate });
    setShowCustomModal(false);
  };

  const summary = data?.summary || {};
  const prevSummary = prevData?.summary || {};
  const hasPrevComparison = Boolean(prevData?.start_date && prevData?.end_date);
  const currentRangeLabel =
    data?.start_date && data?.end_date
      ? data.start_date === data.end_date
        ? fmtShortDate(data.start_date)
        : `${fmtShortDate(data.start_date)} – ${fmtShortDate(data.end_date)}`
      : '';
  const prevRangeLabel =
    prevData?.start_date && prevData?.end_date
      ? prevData.start_date === prevData.end_date
        ? fmtShortDate(prevData.start_date)
        : `${fmtShortDate(prevData.start_date)} – ${fmtShortDate(prevData.end_date)}`
      : '';
  const comparisonRows = useMemo(
    () => [
      { label: 'Page Views', curr: Number(summary.page_views || 0), prev: Number(prevSummary.page_views || 0) },
      { label: 'Unique Visitors', curr: Number(summary.unique_users || 0), prev: Number(prevSummary.unique_users || 0) },
      { label: 'Sessions', curr: Number(summary.sessions || 0), prev: Number(prevSummary.sessions || 0) },
      { label: 'New Visitors', curr: Number(summary.new_users || 0), prev: Number(prevSummary.new_users || 0) },
      { label: 'CTA Clicks', curr: Number(summary.cta_clicks || 0), prev: Number(prevSummary.cta_clicks || 0) },
      { label: 'Checkout Opens (not paid)', curr: Number(summary.checkout_visits || 0), prev: Number(prevSummary.checkout_visits || 0) },
      { label: 'Checkout Users', curr: Number(summary.checkout_users || 0), prev: Number(prevSummary.checkout_users || 0) },
      { label: 'Form Starts', curr: Number(summary.form_starts || 0), prev: Number(prevSummary.form_starts || 0) },
    ],
    [summary, prevSummary],
  );
  const trend = useMemo(() => data?.daily_trend || [], [data]);
  const chartTrend = useMemo(() => {
    if (activeTab === 'daily-comparison' && trend.length <= 1 && prevData?.start_date && prevData.start_date === prevData.end_date) {
      const prevRow = prevData.daily_trend?.[prevData.daily_trend.length - 1] || {
        date: prevData.start_date,
        page_views: Number(prevSummary.page_views || 0),
        unique_users: Number(prevSummary.unique_users || 0),
        sessions: Number(prevSummary.sessions || 0),
        cta_clicks: Number(prevSummary.cta_clicks || 0),
        checkout_visits: Number(prevSummary.checkout_visits || 0),
        checkout_users: Number(prevSummary.checkout_users || 0),
      };
      if (trend.length === 0) return [{ ...prevRow, isPreviousComparison: true }];
      if (prevRow.date !== trend[0]?.date) {
        return [
          { ...prevRow, isPreviousComparison: true },
          { ...trend[0], isPreviousComparison: false },
        ];
      }
    }
    return trend;
  }, [activeTab, prevData, prevSummary, trend]);
  const sources = data?.traffic_sources || [];
  const nextPages = data?.next_pages || [];
  const pageActivity = data?.page_activity || [];
  const maxEventCount = useMemo(
    () => Math.max(1, ...pageActivity.map((ev) => Number(ev.event_count || 0))),
    [pageActivity],
  );
  const meta = TAB_META[activeTab] || TAB_META.overview;

  const maxTrendViews = useMemo(
    () => Math.max(1, ...trend.map((d) => Math.max(Number(d.page_views || 0), Number(d.checkout_visits || 0)))),
    [trend],
  );
  const maxChartTrendViews = useMemo(
    () => Math.max(1, ...chartTrend.map((d) => Math.max(Number(d.page_views || 0), Number(d.checkout_visits || 0)))),
    [chartTrend],
  );

  const totalSourceSessions = useMemo(
    () => Math.max(1, sources.reduce((sum, s) => sum + Number(s.sessions || 0), 0)),
    [sources],
  );

  // Skip incomplete "today" in multi-day ranges so top cards don't show misleading morning "-98%"
  const dailyComparison = useMemo(() => {
    const empty = { page_views: 0, unique_users: 0, sessions: 0, cta_clicks: 0, checkout_visits: 0, checkout_users: 0 };
    if (trend.length === 0) {
      return { latestDate: '', prevDate: '', latest: empty, prev: empty, hasPair: false, isPartialToday: false };
    }

    const todayIst = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    // For multi-day presets (7D / 30D / 90D / Custom), exclude today's incomplete day from the headline comparison
    const completedTrend =
      preset !== 'today' && trend.length >= 2 && trend[trend.length - 1]?.date === todayIst
        ? trend.slice(0, -1)
        : trend;

    const latestRow = completedTrend[completedTrend.length - 1];
    const prevRow = completedTrend.length >= 2 ? completedTrend[completedTrend.length - 2] : empty;
    return {
      latestDate: latestRow?.date || '',
      prevDate: completedTrend.length >= 2 ? prevRow?.date || '' : '',
      latest: latestRow || empty,
      prev: prevRow || empty,
      hasPair: completedTrend.length >= 2,
      isPartialToday: preset === 'today' || latestRow?.date === todayIst,
    };
  }, [trend, preset]);

  // Channel aggregation for Traffic Sources tab
  const channelBreakdown = useMemo(() => {
    const map = new Map();
    for (const s of sources) {
      const ch = s.channel || 'Unassigned';
      const cur = map.get(ch) || { channel: ch, sessions: 0, users: 0, page_views: 0 };
      cur.sessions += Number(s.sessions || 0);
      cur.users += Number(s.users || 0);
      cur.page_views += Number(s.page_views || 0);
      map.set(ch, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.sessions - a.sessions);
  }, [sources]);

  const filteredSources = useMemo(() => {
    const q = sourceSearch.trim().toLowerCase();
    if (!q) return sources;
    return sources.filter(
      (s) =>
        s.source_medium.toLowerCase().includes(q) ||
        s.channel.toLowerCase().includes(q),
    );
  }, [sources, sourceSearch]);

  const sortedDailyDesc = useMemo(() => [...trend].reverse(), [trend]);

  const funnelSteps = [
    {
      label: 'Offer Page Visitors',
      value: Number(summary.unique_users || 0),
      sub: `${fmtNum(summary.page_views)} total views`,
      pct: 100,
      color: 'bg-[#132c39]',
    },
    {
      label: 'CTA Clicks',
      value: Number(summary.cta_click_users || 0),
      sub: `${fmtNum(summary.cta_clicks)} clicks`,
      pct: Math.min(100, Number(summary.cta_rate_pct || 0)),
      color: 'bg-[#006e60]',
    },
    {
      label: 'Opened /checkout (not paid)',
      value: Number(summary.checkout_users || 0),
      sub: `${fmtNum(summary.checkout_visits)} page opens from offer`,
      pct: Math.min(100, Number(summary.checkout_from_visit_rate_pct || 0)),
      color: 'bg-[#52d8b3]',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Top Control Header */}
      <section className="space-y-3 rounded-xl border border-[#d9e2e6] bg-white px-4 py-4 shadow-sm shadow-slate-200/30 sm:space-y-4 sm:px-6 sm:py-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h1 className="truncate text-[17px] font-bold leading-tight tracking-tight text-[#132c39] sm:text-2xl">
                <span className="sm:hidden">{meta.mobileTitle || meta.title}</span>
                <span className="hidden sm:inline">{meta.title}</span>
              </h1>

              {/* Mobile-only compact Filter + Reload icon buttons */}
              <div className="relative flex shrink-0 items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  onClick={() => setShowMobileFilter((v) => !v)}
                  aria-expanded={showMobileFilter}
                  aria-label="Filter timeframe"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#b8c8ce] bg-white px-2.5 text-xs font-semibold text-[#132c39] transition hover:bg-[#eff6f6]"
                >
                  <FontAwesomeIcon className="h-3.5 w-3.5 text-[#006e60]" icon={faSliders} />
                  <span>
                    {preset === 'custom' && appliedRange.startDate
                      ? `${fmtShortDate(appliedRange.startDate)} – ${fmtShortDate(appliedRange.endDate)}`
                      : PRESETS.find((p) => p.id === preset)?.label || '30D'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => loadAnalytics(preset, appliedRange, true)}
                  aria-label="Reload analytics"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#b8c8ce] bg-white text-[#006e60] shadow-sm shadow-slate-200/30 transition hover:bg-[#eff6f6] disabled:opacity-60"
                >
                  <FontAwesomeIcon className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} icon={faRotateRight} />
                </button>

                {showMobileFilter && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowMobileFilter(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 top-11 z-40 w-44 rounded-xl border border-[#d9e2e6] bg-white p-1.5 shadow-xl shadow-slate-900/10">
                      <p className="px-2.5 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-[#526974]">
                        Time Frame
                      </p>
                      {PRESETS.map((p) => {
                        const active = preset === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setShowMobileFilter(false);
                              setPreset(p.id);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${active
                              ? 'bg-[#e3f6ef] text-[#006e60] ring-1 ring-[#bce5d8]'
                              : 'text-[#526974] hover:bg-[#f3f6f7] hover:text-[#132c39]'
                              }`}
                          >
                            <span>{p.label}</span>
                            {active && <span className="h-1.5 w-1.5 rounded-full bg-[#006e60]" />}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileFilter(false);
                          setShowCustomModal(true);
                        }}
                        className={`mt-1 flex w-full items-center justify-between rounded-lg border-t border-[#eaf0f2] px-2.5 py-2 text-left text-xs font-semibold transition ${
                          preset === 'custom'
                            ? 'bg-[#e3f6ef] text-[#006e60] ring-1 ring-[#bce5d8]'
                            : 'text-[#132c39] hover:bg-[#f3f6f7]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <FontAwesomeIcon className="h-3 w-3 text-[#006e60]" icon={faCalendarDays} />
                          {preset === 'custom' && appliedRange.startDate
                            ? `${fmtShortDate(appliedRange.startDate)} – ${fmtShortDate(appliedRange.endDate)}`
                            : 'Select date'}
                        </span>
                        {preset === 'custom' && <span className="h-1.5 w-1.5 rounded-full bg-[#006e60]" />}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Mobile: clean single meta line (zero clutter) */}
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:hidden">
              <span className="inline-flex items-center gap-1 font-semibold text-[#006e60]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#52d8b3]" />
                Live GA4
              </span>
              {data?.start_date && data?.end_date && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="font-medium text-[#132c39]">
                    {fmtShortDate(data.start_date)} – {fmtShortDate(data.end_date)}
                  </span>
                </>
              )}
              {lastUpdated && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-500 tabular-nums">Sync {fmtCountdown(secondsLeft)}</span>
                </>
              )}
            </div>

            {/* Desktop: full badges + subtitle */}
            <div className="mt-2 hidden flex-wrap items-center gap-2 sm:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f6ef] px-2.5 py-0.5 text-[11px] font-semibold text-[#006e60] ring-1 ring-[#bce5d8]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#52d8b3]" />
                Live GA4 · www.niftytrader.in
              </span>
              {lastUpdated && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef3f5] px-2.5 py-0.5 text-[11px] font-medium text-[#526974] tabular-nums">
                  Updated {lastUpdated} · Next sync {fmtCountdown(secondsLeft)}
                </span>
              )}
            </div>
            <p className="mt-1.5 hidden text-sm leading-relaxed text-slate-500 sm:block">
              {meta.subtitle}{' '}
              {data?.start_date && data?.end_date && (
                <span className="font-medium text-[#132c39]">
                  ({fmtFullDate(data.start_date)} – {fmtFullDate(data.end_date)})
                </span>
              )}{' '}
              <span className="text-slate-400">· Auto-syncs every 10 min.</span>
            </p>
          </div>

          {/* Desktop/Tablet preset bar + Separate Select Date button + Refresh button */}
          <div className="hidden sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 xl:shrink-0 xl:flex-nowrap">
            <div className="flex max-w-full items-center overflow-x-auto rounded-lg border border-[#d9e2e6] bg-[#f3f6f7] p-1">
              {PRESETS.map((p) => {
                const active = preset === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setPreset(p.id)}
                    type="button"
                    className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-center text-xs font-semibold transition ${active ? 'bg-[#006e60] text-white shadow-sm' : 'text-[#526974] hover:text-[#132c39]'
                      }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <button
              aria-label="Select custom date range"
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold shadow-sm shadow-slate-200/30 transition ${
                preset === 'custom' && appliedRange.startDate
                  ? 'border-[#006e60] bg-[#e3f6ef] text-[#006e60] ring-1 ring-[#bce5d8] hover:bg-[#d5f0e5]'
                  : 'border-[#b8c8ce] bg-white text-[#132c39] hover:bg-[#eff6f6]'
              }`}
              onClick={() => setShowCustomModal(true)}
              type="button"
            >
              <FontAwesomeIcon className="h-3.5 w-3.5 text-[#006e60]" icon={faCalendarDays} />
              <span>
                {preset === 'custom' && appliedRange.startDate
                  ? `${fmtShortDate(appliedRange.startDate)} – ${fmtShortDate(appliedRange.endDate)}`
                  : 'Select date'}
              </span>
            </button>

            <button
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#b8c8ce] bg-white px-3.5 text-xs font-semibold text-[#132c39] shadow-sm shadow-slate-200/30 transition hover:bg-[#eff6f6] disabled:cursor-wait disabled:opacity-60"
              disabled={loading}
              onClick={() => loadAnalytics(preset, appliedRange, true)}
              type="button"
            >
              <FontAwesomeIcon className={`h-3.5 w-3.5 text-[#006e60] ${loading ? 'animate-spin' : ''}`} icon={faRotateRight} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </section>

      {/* Custom Date Range Popup Modal */}
      {showCustomModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#132c39]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setShowCustomModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Select custom date range"
        >
          <form
            onSubmit={handleApplyCustomDates}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#132c39]">
                  <FontAwesomeIcon className="h-4 w-4 text-[#006e60]" icon={faCalendarDays} />
                  Select Custom Date Range
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Choose start and end dates for <span className="font-mono font-semibold text-[#132c39]">/option-school-offer</span> analytics.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close date picker"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-semibold text-[#132c39]">
                <span>From date</span>
                <input
                  type="date"
                  required
                  value={customStart}
                  max={customEnd || toYmd(new Date())}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-[#132c39] outline-none focus:border-[#006e60] focus:bg-white focus:ring-2 focus:ring-[#bce5d8]"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-semibold text-[#132c39]">
                <span>To date</span>
                <input
                  type="date"
                  required
                  value={customEnd}
                  min={customStart}
                  max={toYmd(new Date())}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-[#132c39] outline-none focus:border-[#006e60] focus:bg-white focus:ring-2 focus:ring-[#bce5d8]"
                />
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="rounded-lg border border-[#b8c8ce] bg-white px-4 py-2 text-xs font-semibold text-[#132c39] transition hover:bg-[#eff6f6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#006e60] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#00574c]"
              >
                Apply Date Range
              </button>
            </div>
          </form>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>{error}</span>
          <button
            className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            onClick={() => loadAnalytics(preset, appliedRange, true)}
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      {loading && data && (
        <div
          aria-label="Refreshing analytics"
          aria-live="polite"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#132c39]/15 backdrop-blur-[1.5px]"
          role="status"
        >
          <div className="flex items-center gap-3 rounded-xl border border-[#d9e2e6] bg-white px-5 py-3.5 shadow-xl shadow-slate-900/10">
            <FontAwesomeIcon className="h-4 w-4 animate-spin text-[#006e60]" icon={faRotateRight} />
            <span className="text-sm font-semibold text-[#132c39]">Refreshing analytics…</span>
          </div>
        </div>
      )}

      {loading && !data ? (
        <SkeletonBlock activeTab={activeTab} />
      ) : (
        <>
          {/* ===================== OVERVIEW TAB ===================== */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
                <KpiCard
                  label="Page Views"
                  value={fmtNum(summary.page_views)}
                  sub={`${fmtNum(summary.sessions)} total sessions`}
                  barColor="bg-gradient-to-r from-[#132c39] to-[#234d63]"
                />
                <KpiCard
                  label="Unique Visitors"
                  value={fmtNum(summary.unique_users)}
                  sub={`${fmtNum(summary.new_users)} new visitors`}
                  barColor="bg-gradient-to-r from-[#006e60] to-[#0d9488]"
                />
                <KpiCard
                  label="CTA Clicks"
                  value={fmtNum(summary.cta_clicks)}
                  sub={`${fmtNum(summary.cta_click_users)} unique users`}
                  badge={`${summary.cta_rate_pct ?? 0}%`}
                  barColor="bg-gradient-to-r from-[#1f4e5f] to-[#52d8b3]"
                />
                <KpiCard
                  label="Checkout Visits"
                  value={fmtNum(summary.checkout_visits)}
                  sub={`${fmtNum(summary.checkout_users)} users from offer`}
                  badge={`${summary.checkout_from_visit_rate_pct ?? 0}%`}
                  barColor="bg-gradient-to-r from-[#0f766e] to-[#52d8b3]"
                />
                <KpiCard
                  className="col-span-2 sm:col-span-1"
                  label="Form Starts"
                  value={fmtNum(summary.form_starts)}
                  sub={`${fmtNum(summary.form_submits)} form submits`}
                  barColor="bg-gradient-to-r from-[#526974] to-[#7c929c]"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-[#132c39]">Daily Traffic &amp; Checkout Trend</h2>
                      <p className="text-xs text-slate-500">Page views vs users who moved to /checkout</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium text-[#526974]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#006e60]" /> Page Views
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#52d8b3]" /> Checkout Visits
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex min-h-[36px] flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-[#d9e2e6] bg-[#f3f7f8] px-3.5 py-2 text-xs text-[#526974]">
                    {(() => {
                      const stripDay = activeDay || trend[trend.length - 1];
                      if (!stripDay) return <span>No daily metrics available for this range.</span>;
                      return (
                        <>
                          <strong className="text-[#132c39]">{fmtFullDate(stripDay.date)}</strong>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#006e60]" />
                            Views: <strong className="text-[#132c39]">{fmtNum(stripDay.page_views)}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#0ea5e9]" />
                            Users: <strong className="text-[#132c39]">{fmtNum(stripDay.unique_users)}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#f59e0b]" />
                            CTA: <strong className="text-[#132c39]">{fmtNum(stripDay.cta_clicks)}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#52d8b3]" />
                            Checkout: <strong className="text-[#006e60]">{fmtNum(stripDay.checkout_visits)}</strong> ({fmtNum(stripDay.checkout_users)} users)
                          </span>
                        </>
                      );
                    })()}
                  </div>

                  {trend.length > 0 ? (
                    <div className="mt-2 flex flex-1 items-end overflow-x-auto pt-2">
                      <div className={`flex h-full min-h-[192px] w-full items-end gap-2 px-1 sm:min-h-[220px] ${trend.length > 5 ? 'min-w-[420px]' : ''}`}>
                        {trend.map((day, index) => {
                          const viewsPct = Math.max(4, Math.round((Number(day.page_views || 0) / maxTrendViews) * 100));
                          const checkoutPct = day.checkout_visits > 0
                            ? Math.max(4, Math.round((Number(day.checkout_visits || 0) / maxTrendViews) * 100))
                            : 0;
                          const active = activeDay?.date === day.date;
                          const tooltipAlign = trend.length > 1 && index === 0
                            ? 'left-0'
                            : trend.length > 1 && index === trend.length - 1
                              ? 'right-0'
                              : 'left-1/2 -translate-x-1/2';

                          return (
                            <button
                              key={day.date}
                              onClick={() => setPinnedDay((prev) => (prev?.date === day.date ? null : day))}
                              onMouseEnter={() => setHoveredDay(day)}
                              onMouseLeave={() => setHoveredDay(null)}
                              type="button"
                              className={`group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5 rounded-lg px-1 pt-2 transition ${active ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                                }`}
                            >
                              {active && (
                                <div className={`pointer-events-none absolute top-1 z-20 w-max rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-[11px] shadow-xl shadow-slate-900/10 ${tooltipAlign}`}>
                                  <div className="mb-1.5 whitespace-nowrap border-b border-slate-100 pb-1 text-[11px] font-bold text-[#132c39]">
                                    {fmtFullDate(day.date)}
                                  </div>
                                  <div className="space-y-1.5 tabular-nums">
                                    <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                                      <span className="inline-flex items-center gap-1.5 text-slate-600">
                                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#006e60]" />
                                        Page Views
                                      </span>
                                      <span className="font-bold text-[#132c39]">
                                        {fmtNum(day.page_views)}{' '}
                                        <span className="font-normal text-slate-400">({fmtNum(day.unique_users)})</span>
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                                      <span className="inline-flex items-center gap-1.5 text-slate-600">
                                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#52d8b3]" />
                                        Checkout Opens
                                      </span>
                                      <span className="font-bold text-[#006e60]">
                                        {fmtNum(day.checkout_visits)}{' '}
                                        <span className="font-normal text-slate-400">({fmtNum(day.checkout_users)})</span>
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                              <div className="flex w-full flex-1 items-end justify-center gap-1">
                                <div
                                  className="w-full max-w-[20px] rounded-t-md bg-[#006e60] transition-all group-hover:bg-[#00574c]"
                                  style={{ height: `${viewsPct}%` }}
                                />
                                <div
                                  className="w-full max-w-[20px] rounded-t-md bg-[#52d8b3] transition-all group-hover:bg-[#2bb893]"
                                  style={{ height: `${checkoutPct}%` }}
                                />
                              </div>
                              <span className="whitespace-nowrap text-[10px] font-medium text-slate-500">
                                {fmtShortDate(day.date)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center text-sm text-slate-400">
                      No daily data available for this date range.
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-4">
                  <h2 className="text-base font-bold text-[#132c39]">Offer Conversion Funnel</h2>
                  <p className="text-xs text-slate-500">Unique user progression from landing to checkout</p>

                  <div className="mt-5 space-y-4">
                    {funnelSteps.map((step, idx) => (
                      <div key={step.label} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <span className="text-xs font-semibold text-[#132c39]">{step.label}</span>
                            <p className="text-[11px] text-slate-500">{step.sub}</p>
                          </div>
                          <div className="text-right tabular-nums">
                            <span className="text-base font-bold text-[#132c39]">{fmtNum(step.value)}</span>
                            <span className="ml-1.5 text-[11px] font-semibold text-slate-500">{step.pct}%</span>
                          </div>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${step.color}`}
                            style={{ width: `${Math.max(step.value > 0 ? 4 : 0, step.pct)}%` }}
                          />
                        </div>
                        {idx < funnelSteps.length - 1 && (
                          <div className="flex justify-center pt-0.5 text-slate-300">
                            <FontAwesomeIcon className="h-3 w-3 rotate-90" icon={faArrowRight} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 rounded-xl border border-[#bce5d8] bg-[#f1faf8] px-3.5 py-2.5 text-[11px] text-[#132c39]">
                    <strong>Paid Purchases ≠ Checkout Page Opens:</strong> Actual completed payments using <code className="font-mono font-bold text-[#006e60]">OPTIONSCHOOL20</code> are shown in the <strong>Dashboard</strong> tab.
                  </div>
                </section>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-7">
                  <div className="border-b border-slate-200/80 px-5 py-4">
                    <h2 className="text-base font-bold text-[#132c39]">Top Traffic Sources</h2>
                    <p className="text-xs text-slate-500">Where visitors came from before landing on /option-school-offer</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Source / Medium</th>
                          <th className="px-4 py-3">Channel</th>
                          <th className="px-4 py-3 text-right">Sessions</th>
                          <th className="px-4 py-3 text-right">Users</th>
                          <th className="px-5 py-3 text-right">Views</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sources.slice(0, 8).map((src) => {
                          const pct = Math.round((Number(src.sessions || 0) / totalSourceSessions) * 100);
                          const chip = CHANNEL_STYLES[src.channel] || 'bg-slate-100 text-slate-600 ring-slate-200';
                          return (
                            <tr key={`${src.source_medium}-${src.channel}`} className="transition hover:bg-[#f1faf8]">
                              <td className="px-5 py-3">
                                <div className="font-semibold text-[#132c39]">{src.source_medium}</div>
                                <div className="mt-1.5 h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-[#e6eef0]">
                                  <div className="h-full rounded-full bg-[#006e60]" style={{ width: `${Math.max(3, pct)}%` }} />
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${chip}`}>
                                  {src.channel}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-[#132c39]">
                                {fmtNum(src.sessions)} <span className="text-[11px] font-medium text-[#526974]">({pct}%)</span>
                              </td>
                              <td className="px-4 py-3 text-right text-slate-700">{fmtNum(src.users)}</td>
                              <td className="px-5 py-3 text-right text-slate-700">{fmtNum(src.page_views)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-5">
                  <div className="border-b border-slate-200/80 px-5 py-4">
                    <h2 className="text-base font-bold text-[#132c39]">Next Pages Visited</h2>
                    <p className="text-xs text-slate-500">Where visitors navigated directly from /option-school-offer</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Page Path</th>
                          <th className="px-4 py-3 text-right">Views</th>
                          <th className="px-5 py-3 text-right">Users</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {nextPages.slice(0, 8).map((pg) => {
                          const isCheckout = pg.page_path.toLowerCase().includes('checkout');
                          return (
                            <tr
                              key={pg.page_path}
                              className={`transition ${isCheckout ? 'bg-[#f1faf8] hover:bg-[#e3f6ef]' : 'hover:bg-slate-50/80'}`}
                            >
                              <td className={`px-5 py-3 text-sm font-medium ${isCheckout ? 'text-[#006e60]' : 'text-[#526974]'}`}>
                                <span className="inline-flex items-center gap-2">
                                  {pg.page_path}
                                  {isCheckout && (
                                    <span className="rounded-full bg-[#e3f6ef] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#006e60] ring-1 ring-[#bce5d8]">
                                      Checkout
                                    </span>
                                  )}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-[#132c39]">{fmtNum(pg.page_views)}</td>
                              <td className="px-5 py-3 text-right text-slate-700">{fmtNum(pg.users)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* ===================== DAILY COMPARISON TAB ===================== */}
          {activeTab === 'daily-comparison' && (
            <>
              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#526974]">
                  {hasPrevComparison
                    ? `Comparing ${currentRangeLabel} vs Previous ${prevRangeLabel}`
                    : `Selected Period (${currentRangeLabel})`}
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
                  <KpiCard
                    label="Page Views"
                    value={fmtNum(summary.page_views)}
                    sub={hasPrevComparison ? `Prev: ${fmtNum(prevSummary.page_views)}` : `${trend.length} active day${trend.length === 1 ? '' : 's'} in range`}
                    delta={hasPrevComparison ? fmtDelta(summary.page_views, prevSummary.page_views) : null}
                    barColor="bg-gradient-to-r from-[#132c39] to-[#234d63]"
                  />
                  <KpiCard
                    label="Unique Users"
                    value={fmtNum(summary.unique_users)}
                    sub={hasPrevComparison ? `Prev: ${fmtNum(prevSummary.unique_users)}` : `${fmtNum(summary.new_users)} new visitors`}
                    delta={hasPrevComparison ? fmtDelta(summary.unique_users, prevSummary.unique_users) : null}
                    barColor="bg-gradient-to-r from-[#006e60] to-[#0d9488]"
                  />
                  <KpiCard
                    label="Sessions"
                    value={fmtNum(summary.sessions)}
                    sub={hasPrevComparison ? `Prev: ${fmtNum(prevSummary.sessions)}` : 'Total visits started'}
                    delta={hasPrevComparison ? fmtDelta(summary.sessions, prevSummary.sessions) : null}
                    barColor="bg-gradient-to-r from-[#1f4e5f] to-[#52d8b3]"
                  />
                  <KpiCard
                    label="CTA Clicks"
                    value={fmtNum(summary.cta_clicks)}
                    sub={hasPrevComparison ? `Prev: ${fmtNum(prevSummary.cta_clicks)}` : `${fmtNum(summary.cta_click_users)} unique users`}
                    delta={hasPrevComparison ? fmtDelta(summary.cta_clicks, prevSummary.cta_clicks) : null}
                    barColor="bg-gradient-to-r from-[#0f766e] to-[#52d8b3]"
                  />
                  <KpiCard
                    className="col-span-2 sm:col-span-1"
                    label="Checkout Opens"
                    value={fmtNum(summary.checkout_visits)}
                    sub={hasPrevComparison ? `Prev: ${fmtNum(prevSummary.checkout_visits)}` : `${fmtNum(summary.checkout_users)} users (not paid)`}
                    delta={hasPrevComparison ? fmtDelta(summary.checkout_visits, prevSummary.checkout_visits) : null}
                    barColor="bg-gradient-to-r from-[#132c39] to-[#52d8b3]"
                  />
                </div>
              </div>

              {dailyComparison.hasPair && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bce5d8] bg-[#f1faf8] px-4 py-2.5 text-xs text-[#132c39]">
                  <span className="font-semibold">
                    Latest full day ({fmtShortDate(dailyComparison.latestDate)}) vs previous ({fmtShortDate(dailyComparison.prevDate)}):
                  </span>
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <span>
                      Views: <strong>{fmtNum(dailyComparison.latest.page_views)}</strong> vs {fmtNum(dailyComparison.prev.page_views)}{' '}
                      <span className="font-bold text-[#006e60]">({fmtDelta(dailyComparison.latest.page_views, dailyComparison.prev.page_views).text})</span>
                    </span>
                    <span>
                      Users: <strong>{fmtNum(dailyComparison.latest.unique_users)}</strong> vs {fmtNum(dailyComparison.prev.unique_users)}
                    </span>
                    <span>
                      Checkout Opens: <strong>{fmtNum(dailyComparison.latest.checkout_visits)}</strong> vs {fmtNum(dailyComparison.prev.checkout_visits)}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#132c39]">Day-by-Day Bar Chart</h2>
                    <p className="text-xs text-slate-500">Hover any date for full breakdown</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium text-[#526974]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#006e60]" /> Offer Page Views
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#52d8b3]" /> Opened /checkout (not paid)
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex min-h-[36px] flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-[#d9e2e6] bg-[#f3f7f8] px-3.5 py-2 text-xs text-[#526974]">
                  {(() => {
                    const stripDay = activeDay || chartTrend[chartTrend.length - 1];
                    if (!stripDay) return <span>No daily metrics available for this range.</span>;
                    return (
                      <>
                        <strong className="text-[#132c39]">{fmtFullDate(stripDay.date)}</strong>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#006e60]" />
                          Views: <strong className="text-[#132c39]">{fmtNum(stripDay.page_views)}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#0ea5e9]" />
                          Users: <strong className="text-[#132c39]">{fmtNum(stripDay.unique_users)}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#6366f1]" />
                          Sessions: <strong className="text-[#132c39]">{fmtNum(stripDay.sessions)}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#f59e0b]" />
                          CTA: <strong className="text-[#132c39]">{fmtNum(stripDay.cta_clicks)}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#52d8b3]" />
                          Checkout: <strong className="text-[#006e60]">{fmtNum(stripDay.checkout_visits)}</strong> ({fmtNum(stripDay.checkout_users)} users)
                        </span>
                      </>
                    );
                  })()}
                </div>

                {chartTrend.length > 0 ? (
                  <div className="mt-2 flex flex-1 items-end overflow-x-auto pt-2">
                    <div className={`flex h-full min-h-[192px] w-full items-end gap-2 px-1 sm:min-h-[220px] ${chartTrend.length > 5 ? 'min-w-[460px]' : ''}`}>
                      {chartTrend.map((day, index) => {
                        const viewsPct = Math.max(4, Math.round((Number(day.page_views || 0) / maxChartTrendViews) * 100));
                        const checkoutPct = day.checkout_visits > 0
                          ? Math.max(4, Math.round((Number(day.checkout_visits || 0) / maxChartTrendViews) * 100))
                          : 0;
                        const active = activeDay?.date === day.date;
                        const tooltipAlign = chartTrend.length > 1 && index === 0
                          ? 'left-0'
                          : chartTrend.length > 1 && index === chartTrend.length - 1
                            ? 'right-0'
                            : 'left-1/2 -translate-x-1/2';
                        return (
                          <button
                            key={day.date}
                            onClick={() => setPinnedDay((prev) => (prev?.date === day.date ? null : day))}
                            onMouseEnter={() => setHoveredDay(day)}
                            onMouseLeave={() => setHoveredDay(null)}
                            type="button"
                            className={`group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5 rounded-lg px-1 pt-2 transition ${active ? 'bg-slate-100/80' : 'hover:bg-slate-50'
                              }`}
                          >
                            {active && (
                              <div className={`pointer-events-none absolute top-1 z-20 w-max rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-[11px] shadow-xl shadow-slate-900/10 ${tooltipAlign}`}>
                                <div className="mb-1.5 whitespace-nowrap border-b border-slate-100 pb-1 text-[11px] font-bold text-[#132c39]">
                                  {fmtFullDate(day.date)}
                                </div>
                                <div className="space-y-1.5 tabular-nums">
                                  <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#006e60]" />
                                      Page Views
                                    </span>
                                    <span className="font-bold text-[#132c39]">
                                      {fmtNum(day.page_views)}{' '}
                                      <span className="font-normal text-slate-400">({fmtNum(day.unique_users)})</span>
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-5 whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#52d8b3]" />
                                      Checkout Opens
                                    </span>
                                    <span className="font-bold text-[#006e60]">
                                      {fmtNum(day.checkout_visits)}{' '}
                                      <span className="font-normal text-slate-400">({fmtNum(day.checkout_users)})</span>
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className="flex w-full flex-1 items-end justify-center gap-1">
                              <div className="w-full max-w-[22px] rounded-t-md bg-[#006e60] transition-all group-hover:bg-[#00574c]" style={{ height: `${viewsPct}%` }} />
                              <div className="w-full max-w-[22px] rounded-t-md bg-[#52d8b3] transition-all group-hover:bg-[#2bb893]" style={{ height: `${checkoutPct}%` }} />
                            </div>
                            <span className="whitespace-nowrap text-[10px] font-medium text-slate-500">
                              {fmtShortDate(day.date)}{day.isPreviousComparison ? ' (Prev)' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex h-40 items-center justify-center text-sm text-slate-400">
                    No daily records found for this date range.
                  </div>
                )}
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-5">
                  <div className="border-b border-slate-200/80 px-5 py-4">
                    <h2 className="text-base font-bold text-[#132c39]">Page Activity</h2>
                    <p className="text-xs text-slate-500">Event counts include repeat actions by the same user</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="w-10 px-4 py-3">#</th>
                          <th className="px-3 py-3">Event Name</th>
                          <th className="px-3 py-3 text-right">Users</th>
                          <th className="px-4 py-3 text-right">Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pageActivity.map((ev, idx) => {
                          const pct = Math.max(3, Math.round((Number(ev.event_count || 0) / maxEventCount) * 100));
                          return (
                            <tr key={ev.event_name} className="transition hover:bg-[#f1faf8]">
                              <td className="px-4 py-2.5 text-xs font-medium text-slate-400">{idx + 1}.</td>
                              <td className="px-3 py-2.5">
                                <div className="text-sm font-medium text-[#526974]">{ev.event_name}</div>
                                <div className="mt-1 h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-[#e6eef0]">
                                  <div className="h-full rounded-full bg-[#006e60]" style={{ width: `${pct}%` }} />
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-right text-xs text-slate-700">{fmtNum(ev.active_users)}</td>
                              <td className="px-4 py-2.5 text-right text-xs font-semibold text-[#132c39]">{fmtNum(ev.event_count)}</td>
                            </tr>
                          );
                        })}
                        {pageActivity.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-5 py-10 text-center text-xs text-slate-400">
                              No page activity events found for this range.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {hasPrevComparison && (
                <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-3.5">
                    <div>
                      <h2 className="text-base font-bold text-[#132c39]">Period Comparison Summary</h2>
                      <p className="text-xs text-slate-500">
                        Exact side-by-side comparison of <strong className="text-[#132c39]">{currentRangeLabel}</strong> vs previous <strong className="text-[#132c39]">{prevRangeLabel}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Metric</th>
                          <th className="px-4 py-3 text-right">Current ({currentRangeLabel})</th>
                          <th className="px-4 py-3 text-right">Previous ({prevRangeLabel})</th>
                          <th className="px-4 py-3 text-right">Diff</th>
                          <th className="px-5 py-3 text-right">Change %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {comparisonRows.map((row) => {
                          const diff = row.curr - row.prev;
                          const delta = fmtDelta(row.curr, row.prev);
                          return (
                            <tr key={row.label} className="transition hover:bg-[#f1faf8]">
                              <td className="px-5 py-2.5 font-semibold text-[#132c39]">{row.label}</td>
                              <td className="px-4 py-2.5 text-right font-bold text-[#132c39]">{fmtNum(row.curr)}</td>
                              <td className="px-4 py-2.5 text-right text-slate-600">{fmtNum(row.prev)}</td>
                              <td className={`px-4 py-2.5 text-right font-semibold ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                                {diff > 0 ? `+${fmtNum(diff)}` : fmtNum(diff)}
                              </td>
                              <td className="px-5 py-2.5 text-right">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${
                                    delta.pos === true
                                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                      : delta.pos === false
                                        ? 'bg-rose-50 text-rose-700 ring-rose-200'
                                        : 'bg-slate-100 text-slate-600 ring-slate-200'
                                  }`}
                                >
                                  {delta.text}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <div className="border-b border-slate-200/80 px-5 py-4">
                  <h2 className="text-base font-bold text-[#132c39]">Daily Breakdown Table</h2>
                  <p className="text-xs text-slate-500">Exact day-wise counts for the selected date range (newest first)</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm tabular-nums">
                    <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Page Views</th>
                        <th className="px-4 py-3 text-right">Unique Users</th>
                        <th className="px-4 py-3 text-right">Sessions</th>
                        <th className="px-4 py-3 text-right">CTA Clicks</th>
                        <th className="px-4 py-3 text-right">Checkout Views</th>
                        <th className="px-4 py-3 text-right">Checkout Users</th>
                        <th className="px-5 py-3 text-right">Checkout Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedDailyDesc.map((day) => {
                        const rate = day.unique_users > 0
                          ? ((day.checkout_users / day.unique_users) * 100).toFixed(1)
                          : '0.0';
                        return (
                          <tr key={day.date} className="transition hover:bg-[#f1faf8]">
                            <td className="px-5 py-3 font-semibold text-[#132c39]">{fmtFullDate(day.date)}</td>
                            <td className="px-4 py-3 text-right font-semibold text-[#132c39]">{fmtNum(day.page_views)}</td>
                            <td className="px-4 py-3 text-right text-slate-700">{fmtNum(day.unique_users)}</td>
                            <td className="px-4 py-3 text-right text-slate-700">{fmtNum(day.sessions)}</td>
                            <td className="px-4 py-3 text-right text-[#006e60] font-medium">{fmtNum(day.cta_clicks)}</td>
                            <td className="px-4 py-3 text-right font-semibold text-[#006e60]">{fmtNum(day.checkout_visits)}</td>
                            <td className="px-4 py-3 text-right text-slate-700">{fmtNum(day.checkout_users)}</td>
                            <td className="px-5 py-3 text-right">
                              <span className="rounded-full bg-[#e3f6ef] px-2 py-0.5 text-xs font-semibold text-[#006e60]">
                                {rate}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {sortedDailyDesc.length === 0 && (
                        <tr>
                          <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                            No daily data available for this range.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* ===================== TRAFFIC SOURCES TAB ===================== */}
          {activeTab === 'traffic-sources' && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {channelBreakdown.slice(0, 4).map((ch) => {
                  const share = Math.round((ch.sessions / totalSourceSessions) * 100);
                  return (
                    <KpiCard
                      key={ch.channel}
                      label={ch.channel}
                      value={fmtNum(ch.sessions)}
                      sub={`${fmtNum(ch.users)} users · ${fmtNum(ch.page_views)} views`}
                      badge={`${share}%`}
                      barColor="bg-gradient-to-r from-[#132c39] to-[#52d8b3]"
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-7">
                  <div className="flex flex-col gap-3 border-b border-slate-200/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-bold text-[#132c39]">All Acquisition Sources</h2>
                      <p className="text-xs text-slate-500">Source / Medium breakdown for /option-school-offer</p>
                    </div>
                    <input
                      type="search"
                      value={sourceSearch}
                      onChange={(e) => {
                        setSourceSearch(e.target.value);
                        setSourcesPage(1);
                      }}
                      placeholder="Filter source or channel…"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-[#132c39] outline-none focus:border-[#006e60] focus:ring-2 focus:ring-[#bce5d8] sm:w-56"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Source / Medium</th>
                          <th className="px-4 py-3">Channel</th>
                          <th className="px-4 py-3 text-right">Sessions</th>
                          <th className="px-4 py-3 text-right">Users</th>
                          <th className="px-5 py-3 text-right">Views</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(() => {
                          const totalSourcePages = Math.max(1, Math.ceil(filteredSources.length / ANALYTICS_PAGE_SIZE));
                          const safeSourcePage = Math.min(sourcesPage, totalSourcePages);
                          const pagedSources = filteredSources.slice(
                            (safeSourcePage - 1) * ANALYTICS_PAGE_SIZE,
                            safeSourcePage * ANALYTICS_PAGE_SIZE,
                          );
                          return pagedSources.map((src) => {
                            const pct = Math.round((Number(src.sessions || 0) / totalSourceSessions) * 100);
                            const chip = CHANNEL_STYLES[src.channel] || 'bg-slate-100 text-slate-600 ring-slate-200';
                            return (
                              <tr key={`${src.source_medium}-${src.channel}`} className="transition hover:bg-[#f1faf8]">
                                <td className="px-5 py-3">
                                  <div className="font-semibold text-[#132c39]">{src.source_medium}</div>
                                  <div className="mt-1.5 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-[#e6eef0]">
                                    <div className="h-full rounded-full bg-[#006e60]" style={{ width: `${Math.max(3, pct)}%` }} />
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${chip}`}>
                                    {src.channel}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-[#132c39]">
                                  {fmtNum(src.sessions)} <span className="text-[11px] font-medium text-[#526974]">({pct}%)</span>
                                </td>
                                <td className="px-4 py-3 text-right text-slate-700">{fmtNum(src.users)}</td>
                                <td className="px-5 py-3 text-right text-slate-700">{fmtNum(src.page_views)}</td>
                              </tr>
                            );
                          });
                        })()}
                        {filteredSources.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                              No sources match this filter.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  {filteredSources.length > ANALYTICS_PAGE_SIZE && (() => {
                    const totalSourcePages = Math.ceil(filteredSources.length / ANALYTICS_PAGE_SIZE);
                    const safeSourcePage = Math.min(sourcesPage, totalSourcePages);
                    const start = (safeSourcePage - 1) * ANALYTICS_PAGE_SIZE + 1;
                    const end = Math.min(safeSourcePage * ANALYTICS_PAGE_SIZE, filteredSources.length);
                    return (
                      <div className="flex items-center justify-between border-t border-slate-200/80 bg-[#fafcfd] px-5 py-3 text-xs text-[#526974]">
                        <span>
                          Showing <strong className="font-semibold text-[#132c39]">{start}–{end}</strong> of{' '}
                          <strong className="font-semibold text-[#132c39]">{filteredSources.length}</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            className="rounded-md border border-[#b8c8ce] bg-white px-2.5 py-1 font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
                            disabled={safeSourcePage <= 1}
                            onClick={() => setSourcesPage((p) => Math.max(1, p - 1))}
                            type="button"
                          >
                            Prev
                          </button>
                          <span className="font-semibold text-[#132c39] tabular-nums">
                            {safeSourcePage} / {totalSourcePages}
                          </span>
                          <button
                            className="rounded-md border border-[#b8c8ce] bg-white px-2.5 py-1 font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
                            disabled={safeSourcePage >= totalSourcePages}
                            onClick={() => setSourcesPage((p) => Math.min(totalSourcePages, p + 1))}
                            type="button"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </section>

                <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] xl:col-span-5">
                  <div className="border-b border-slate-200/80 px-5 py-4">
                    <h2 className="text-base font-bold text-[#132c39]">Next Pages Visited</h2>
                    <p className="text-xs text-slate-500">Exit &amp; checkout paths directly from /option-school-offer</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Page Path</th>
                          <th className="px-4 py-3 text-right">Views</th>
                          <th className="px-5 py-3 text-right">Users</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(() => {
                          const totalNextPages = Math.max(1, Math.ceil(nextPages.length / ANALYTICS_PAGE_SIZE));
                          const safeNextPage = Math.min(pagesPage, totalNextPages);
                          const pagedNextPages = nextPages.slice(
                            (safeNextPage - 1) * ANALYTICS_PAGE_SIZE,
                            safeNextPage * ANALYTICS_PAGE_SIZE,
                          );
                          return pagedNextPages.map((pg) => {
                            const isCheckout = pg.page_path.toLowerCase().includes('checkout');
                            return (
                              <tr
                                key={pg.page_path}
                                className={`transition ${isCheckout ? 'bg-[#f1faf8] hover:bg-[#e3f6ef]' : 'hover:bg-slate-50/80'}`}
                              >
                                <td className={`px-5 py-3 text-sm font-medium ${isCheckout ? 'text-[#006e60]' : 'text-[#526974]'}`}>
                                  <span className="inline-flex items-center gap-2">
                                    {pg.page_path}
                                    {isCheckout && (
                                      <span className="rounded-full bg-[#e3f6ef] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#006e60] ring-1 ring-[#bce5d8]">
                                        Checkout
                                      </span>
                                    )}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-[#132c39]">{fmtNum(pg.page_views)}</td>
                                <td className="px-5 py-3 text-right text-slate-700">{fmtNum(pg.users)}</td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                  {nextPages.length > ANALYTICS_PAGE_SIZE && (() => {
                    const totalNextPages = Math.ceil(nextPages.length / ANALYTICS_PAGE_SIZE);
                    const safeNextPage = Math.min(pagesPage, totalNextPages);
                    const start = (safeNextPage - 1) * ANALYTICS_PAGE_SIZE + 1;
                    const end = Math.min(safeNextPage * ANALYTICS_PAGE_SIZE, nextPages.length);
                    return (
                      <div className="flex items-center justify-between border-t border-slate-200/80 bg-[#fafcfd] px-5 py-3 text-xs text-[#526974]">
                        <span>
                          Showing <strong className="font-semibold text-[#132c39]">{start}–{end}</strong> of{' '}
                          <strong className="font-semibold text-[#132c39]">{nextPages.length}</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            className="rounded-md border border-[#b8c8ce] bg-white px-2.5 py-1 font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
                            disabled={safeNextPage <= 1}
                            onClick={() => setPagesPage((p) => Math.max(1, p - 1))}
                            type="button"
                          >
                            Prev
                          </button>
                          <span className="font-semibold text-[#132c39] tabular-nums">
                            {safeNextPage} / {totalNextPages}
                          </span>
                          <button
                            className="rounded-md border border-[#b8c8ce] bg-white px-2.5 py-1 font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
                            disabled={safeNextPage >= totalNextPages}
                            onClick={() => setPagesPage((p) => Math.min(totalNextPages, p + 1))}
                            type="button"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
