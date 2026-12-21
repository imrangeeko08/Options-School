'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotateRight } from '@fortawesome/free-solid-svg-icons';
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

function downloadCsv(records) {
  const fields = ['sr_no', 'user_id', 'user_name', 'email', 'mobile', 'product_name', 'plan_name', 'plan_type', 'promo_code', 'original_plan_price', 'discount_amount', 'paid_amount', 'payment_date', 'plan_start_date', 'plan_expiry_date', 'validity_in_months', 'validity_in_days', 'remaining_days', 'membership_status', 'order_id', 'payment_id'];
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = [fields.join(','), ...records.map((record) => fields.map((field) => escape(record[field])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'options-school-promo-report.csv';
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
    <div className="min-w-0 animate-pulse rounded-xl border border-[#d9e2e6] bg-white px-4 py-3.5 shadow-sm shadow-slate-200/30">
      <div className="flex items-center justify-between gap-2">
        <div className="h-3 w-24 rounded bg-[#eaf0f2]" />
        <div className="h-8 w-8 shrink-0 rounded-lg bg-[#eaf0f2]" />
      </div>
      <div className="mt-2 h-6 w-24 rounded bg-[#dfe8ec] sm:h-7 sm:w-28" />
      <div className="mt-1.5 h-3 w-32 rounded bg-[#eff4f6]" />
    </div>
  );
}

export default function DashboardContent() {
  const [report, setReport] = useState({ source: '', raw: null, version: 0 });
  const [requestState, setRequestState] = useState({ type: 'loading', message: 'Loading payments…' });
  const [isLoading, setIsLoading] = useState(true);
  const requestIdRef = useRef(0);
  const records = paymentRows(report.raw) ?? [];
  const metrics = getMetrics(records);

  const fetchReport = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    try {
      const result = await getPartnerPromoReport();
      if (requestId !== requestIdRef.current) return;
      const rows = paymentRows(result?.raw);
      if (!rows) {
        throw new Error('Report unavailable');
      }
      setReport((previous) => ({ source: 'Live', raw: result.raw, version: previous.version || 1 }));
      setRequestState({ type: 'success', message: rows.length ? `${rows.length.toLocaleString('en-IN')} payments loaded.` : 'No payments found for this promo code.' });
    } catch {
      if (requestId === requestIdRef.current) {
        setRequestState({ type: 'error', message: 'The payment report is unavailable. Please try again later.' });
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    getPartnerPromoReport()
      .then((result) => {
        if (requestId !== requestIdRef.current) return;
        const rows = paymentRows(result?.raw);
        if (!rows) throw new Error('Report unavailable');
        setReport((previous) => ({ source: 'Live', raw: result.raw, version: previous.version || 1 }));
        setRequestState({ type: 'success', message: rows.length ? `${rows.length.toLocaleString('en-IN')} payments loaded.` : 'No payments found for this promo code.' });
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
  }, []);

  function handleRefresh() {
    setIsLoading(true);
    setRequestState({ type: 'loading', message: 'Loading payments…' });
    fetchReport();
  }

  return (
    <div className="space-y-5 pb-8">
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-[#132c39] xl:text-3xl">Options School Dashboard</h1>
          <p className="mt-1 text-xs text-[#526974] xl:text-sm">Partner promo enrollments, revenue &amp; active memberships.</p>
        </div>
        <div className="flex items-center gap-2 self-start lg:shrink-0 lg:self-auto">
          <div className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#bce5d8] bg-[#f5fbf9] px-3 py-2 text-[11px] font-semibold text-[#006e60] sm:gap-2 sm:px-3.5 sm:text-xs">
            <span className="uppercase tracking-wider text-[#526974]">Promo code</span>
            <span className="font-mono text-xs font-bold text-[#006e60] sm:text-sm">{process.env.PARTNER_PROMO_CODE}</span>
          </div>
          <button
            aria-label="Refresh report"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#b8c8ce] bg-white px-3 text-xs font-semibold text-[#132c39] shadow-sm shadow-slate-200/30 transition hover:bg-[#eff6f6] disabled:cursor-wait disabled:opacity-60 sm:gap-2 sm:px-3.5 sm:text-sm"
            disabled={isLoading}
            onClick={handleRefresh}
            type="button"
          >
            <FontAwesomeIcon className={`h-3.5 w-3.5 text-[#006e60] ${isLoading ? 'animate-spin' : ''}`} icon={faRotateRight} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {isLoading && !report.raw && (
        <div aria-label="Loading payment summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>
      )}

      {report.raw && (
        <dl aria-label="Payment summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <MetricCard accent="teal" caption="Unique paid users in this report" icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>} label="Unique paid users" value={metrics.students.toLocaleString('en-IN')} />
          <MetricCard accent="sea" caption="Total amount collected" icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2v20m5-16.5c0-1.4-2.24-2.5-5-2.5S7 4.1 7 5.5 9.24 8 12 8s5 1.1 5 2.5-2.24 2.5-5 2.5" /></svg>} label="Total paid amount" value={formatMoney(metrics.revenue)} />
          <MetricCard accent="amber" caption="Promo benefit used by students" icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M20 12V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v5m16 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5" /></svg>} label="Total discount" value={formatMoney(metrics.discount)} />
          <MetricCard accent="sky" caption="Memberships currently active" icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m8 12 2.5 2.5L16 9" /><circle cx="12" cy="12" r="9" /></svg>} label="Active memberships" value={metrics.active.toLocaleString('en-IN')} />
        </dl>
      )}

      {requestState.type === 'error' && (
        <p className="rounded-lg border border-[#f3c7bb] bg-[#fff1ed] px-4 py-3 text-sm text-[#a43118]" role="status">
          {requestState.message}
        </p>
      )}

      <PromoReportTable key={report.version} report={report} records={records} busy={isLoading}
        onDownload={() => downloadCsv(records)} />
    </div>
  );
}
