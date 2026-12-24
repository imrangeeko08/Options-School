'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faCopy, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { getPartnerPromoReport } from '@/services';
import MetricCard from '@/components/dashboard/MetricCard';
import PromoReportTable from '@/components/dashboard/PromoReportTable';

function formatMoney(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0);
}

function getMetrics(records) {
  const number = (value) => Number(String(value ?? 0).replace(/,/g, '')) || 0;
  return {
    students: new Set(records.map((record) => String(record.user_id || record.email || record.mobile || '')).filter(Boolean)).size,
    revenue: records.reduce((total, record) => total + number(record.paid_amount), 0),
    discount: records.reduce((total, record) => total + number(record.discount_amount), 0),
    active: records.filter((record) => String(record.membership_status || '').toLowerCase() === 'active').length,
  };
}

const PROMO_TABS = String(process.env.PARTNER_PROMO_CODES || 'OPTIONSCHOOL20,OPTIONSCHOOL25')
  .split(',')
  .map((code) => code.trim())
  .filter(Boolean);

function downloadCsv(records, promoCode = 'options-school') {
  const fields = ['sr_no', 'user_id', 'user_name', 'email', 'mobile', 'product_name', 'plan_name', 'plan_type', 'promo_code', 'original_plan_price', 'discount_amount', 'paid_amount', 'payment_date', 'plan_start_date', 'plan_expiry_date', 'validity_in_months', 'validity_in_days', 'remaining_days', 'membership_status', 'order_id', 'payment_id'];
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = [fields.join(','), ...records.map((record) => fields.map((field) => escape(record[field])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${promoCode.toLowerCase()}-promo-report.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function paymentRows(raw) {
  if (raw?.result === 0 && raw.resultMessage === 'Data Not Found.') return [];
  if ([1, '1', true, 'Success'].includes(raw?.result) && Array.isArray(raw.resultData)) {
    return raw.resultData;
  }
  return null;
}

function MetricCardSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm animate-pulse">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-slate-200" />
      <div className="flex items-center justify-between gap-2">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="h-9 w-9 shrink-0 rounded-xl bg-slate-100" />
      </div>
      <div className="mt-3 h-7 w-28 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
    </div>
  );
}

export default function DashboardContent() {
  const [promoCode, setPromoCode] = useState(PROMO_TABS[0] || process.env.PARTNER_PROMO_CODE || 'OPTIONSCHOOL20');
  const [report, setReport] = useState({ source: '', raw: null, version: 0 });
  const [requestState, setRequestState] = useState({ type: 'loading', message: 'Loading payments…' });
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(120);
  const requestIdRef = useRef(0);
  const records = paymentRows(report.raw) ?? [];
  const metrics = getMetrics(records);

  const formatUpdatedTime = (ts = Date.now()) =>
    new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(ts));

  const formatCountdown = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const fetchReport = useCallback(async (forceRefresh = false, targetPromo = promoCode) => {
    const requestId = ++requestIdRef.current;
    try {
      const result = await getPartnerPromoReport({ refresh: forceRefresh, promoCode: targetPromo });
      if (requestId !== requestIdRef.current) return;
      const rows = paymentRows(result?.raw);
      if (!rows) {
        throw new Error('Report unavailable');
      }
      const meta = result?.raw?.cache_meta;
      const fetchedTs = meta?.fetched_at || Date.now();
      const expiresTs = meta?.expires_at || fetchedTs + 120_000;
      setReport((previous) => ({ source: 'Live', raw: result.raw, version: previous.version || 1 }));
      setLastUpdated(formatUpdatedTime(fetchedTs));
      setSecondsLeft(Math.max(0, Math.round((expiresTs - Date.now()) / 1000)));
      setRequestState({
        type: 'success',
        message: rows.length
          ? `${rows.length.toLocaleString('en-IN')} payments loaded.`
          : 'No payments found for this promo code.',
      });
    } catch {
      if (requestId === requestIdRef.current) {
        setRequestState({ type: 'error', message: 'The payment report is unavailable. Please try again later.' });
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, [promoCode]);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    getPartnerPromoReport({ promoCode })
      .then((result) => {
        if (requestId !== requestIdRef.current) return;
        const rows = paymentRows(result?.raw);
        if (!rows) throw new Error('Report unavailable');
        const meta = result?.raw?.cache_meta;
        const fetchedTs = meta?.fetched_at || Date.now();
        const expiresTs = meta?.expires_at || fetchedTs + 120_000;
        setReport((previous) => ({ source: 'Live', raw: result.raw, version: previous.version || 1 }));
        setLastUpdated(formatUpdatedTime(fetchedTs));
        setSecondsLeft(Math.max(0, Math.round((expiresTs - Date.now()) / 1000)));
        setRequestState({
          type: 'success',
          message: rows.length
            ? `${rows.length.toLocaleString('en-IN')} payments loaded.`
            : 'No payments found for this promo code.',
        });
      })
      .catch(() => {
        if (requestId === requestIdRef.current) {
          setRequestState({ type: 'error', message: 'The payment report is unavailable. Please try again later.' });
        }
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setIsLoading(false);
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, [promoCode]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          fetchReport(true, promoCode);
          return 120;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchReport, promoCode]);

  function handleSelectPromo(nextCode) {
    if (nextCode === promoCode) return;
    setPromoCode(nextCode);
    setCopied(false);
    setIsLoading(true);
    setRequestState({ type: 'loading', message: `Loading ${nextCode} payments…` });
  }

  function handleRefresh() {
    setIsLoading(true);
    setRequestState({ type: 'loading', message: 'Refreshing payments…' });
    fetchReport(true, promoCode);
  }

  function handleCopyPromo() {
    if (!promoCode || !navigator?.clipboard) return;
    navigator.clipboard.writeText(promoCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="space-y-6 pb-8">
      <section className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:gap-4 sm:px-6 sm:py-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-2xl">
              Options School Dashboard
            </h1>
            {lastUpdated && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f6ef] px-2.5 py-0.5 text-[10px] font-medium text-[#006e60] ring-1 ring-[#bce5d8] tabular-nums sm:text-[11px]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#52d8b3]" />
                Updated {lastUpdated} · Next sync {formatCountdown(secondsLeft)}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Partner promo enrollments, revenue collected &amp; active memberships.{' '}
            <span className="text-slate-400">Live payment data — auto-refreshes every 2 min.</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 xl:shrink-0">
          <div aria-label="Promo code tabs" className="inline-flex items-center rounded-lg border border-[#d9e2e6] bg-[#f3f6f7] p-1" role="tablist">
            {PROMO_TABS.map((code) => {
              const active = promoCode === code;
              return (
                <button
                  key={code}
                  aria-selected={active}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-xs font-bold transition sm:px-3 ${
                    active ? 'bg-[#006e60] text-white shadow-sm' : 'text-[#526974] hover:text-[#132c39]'
                  }`}
                  onClick={() => handleSelectPromo(code)}
                  role="tab"
                  type="button"
                >
                  {code}
                </button>
              );
            })}
          </div>

          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#bce5d8] bg-[#f1faf8] px-3 text-xs font-semibold text-[#006e60] transition hover:bg-[#e3f6ef]"
            onClick={handleCopyPromo}
            title="Click to copy selected promo code"
            type="button"
          >
            <FontAwesomeIcon className="h-3.5 w-3.5 shrink-0 text-[#006e60]" icon={copied ? faCheck : faCopy} />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            aria-label="Refresh report"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#b8c8ce] bg-white px-3.5 text-xs font-semibold text-[#132c39] shadow-sm shadow-slate-200/30 transition hover:bg-[#eff6f6] disabled:cursor-wait disabled:opacity-60 sm:text-sm"
            disabled={isLoading}
            onClick={handleRefresh}
            type="button"
          >
            <FontAwesomeIcon className={`h-3.5 w-3.5 text-[#006e60] ${isLoading ? 'animate-spin' : ''}`} icon={faRotateRight} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {isLoading && report.raw && (
        <div
          aria-label="Refreshing report"
          aria-live="polite"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#132c39]/15 backdrop-blur-[1.5px]"
          role="status"
        >
          <div className="flex items-center gap-3 rounded-xl border border-[#d9e2e6] bg-white px-5 py-3.5 shadow-xl shadow-slate-900/10">
            <FontAwesomeIcon className="h-4 w-4 animate-spin text-[#006e60]" icon={faRotateRight} />
            <span className="text-sm font-semibold text-[#132c39]">Refreshing payments…</span>
          </div>
        </div>
      )}

      {isLoading && !report.raw && (
        <div aria-label="Loading payment summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>
      )}

      {report.raw && (
        <dl aria-label="Payment summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricCard
            accent="teal"
            caption="Unique paid users using this promo"
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>}
            label="Unique paid users"
            value={metrics.students.toLocaleString('en-IN')}
          />
          <MetricCard
            accent="sea"
            caption="Total net revenue collected"
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2v20m5-16.5c0-1.4-2.24-2.5-5-2.5S7 4.1 7 5.5 9.24 8 12 8s5 1.1 5 2.5-2.24 2.5-5 2.5" /></svg>}
            label="Total paid amount"
            value={formatMoney(metrics.revenue)}
          />
          <MetricCard
            accent="amber"
            caption="Total promo discount applied"
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M20 12V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v5m16 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5" /></svg>}
            label="Total discount"
            value={formatMoney(metrics.discount)}
          />
          <MetricCard
            accent="sky"
            caption="Memberships currently active"
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m8 12 2.5 2.5L16 9" /><circle cx="12" cy="12" r="9" /></svg>}
            label="Active memberships"
            value={metrics.active.toLocaleString('en-IN')}
          />
        </dl>
      )}

      {requestState.type === 'error' && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="status">
          <span>{requestState.message}</span>
          <button
            className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            onClick={handleRefresh}
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      <PromoReportTable
        key={report.version}
        report={report}
        records={records}
        busy={isLoading}
        onDownload={() => downloadCsv(records, promoCode)}
      />
    </div>
  );
}
