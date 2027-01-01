'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight, faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import ManageColumnsMenu from '@/components/dashboard/ManageColumnsMenu';

function formatMoney(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return String(value).replace('T', ' ');
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function formatDateTime(value) {
  if (!value) return '—';
  const str = String(value).trim();
  if (!/[T ]\d{2}:\d{2}/.test(str)) {
    return formatDate(str);
  }
  const date = new Date(str);
  if (Number.isNaN(date.valueOf())) return str.replace('T', ' ');
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

const ALL_COLUMNS = [
  {
    id: 'sr_no',
    label: '#',
    defaultVisible: true,
    thClass: 'pl-6',
    tdClass: 'pl-6 text-xs font-medium text-[#526974]',
    skeleton: () => <div className="h-4 w-6 rounded bg-[#eff4f6]" />,
    render: (record, index) => record.sr_no ?? index + 1,
  },
  {
    id: 'student',
    label: 'Student',
    defaultVisible: true,
    skeleton: () => (
      <>
        <div className="h-4 w-28 rounded bg-[#dfe8ec]" />
        <div className="mt-1.5 h-3 w-16 rounded bg-[#eff4f6]" />
      </>
    ),
    render: (record) => (
      <>
        <p className="font-semibold text-[#132c39]">{record.user_name || 'Unnamed student'}</p>
        <p className="mt-0.5 text-xs text-[#526974]">{record.user_id ? `ID: ${record.user_id}` : '—'}</p>
      </>
    ),
  },
  {
    id: 'contact',
    label: 'Contact',
    defaultVisible: true,
    skeleton: () => (
      <>
        <div className="h-4 w-36 rounded bg-[#dfe8ec]" />
        <div className="mt-1.5 h-3 w-24 rounded bg-[#eff4f6]" />
      </>
    ),
    render: (record) => (
      <>
        <p className="text-[#132c39]">{record.email || '—'}</p>
        <p className="mt-0.5 text-xs font-medium text-[#526974]">{record.mobile || '—'}</p>
      </>
    ),
  },
  {
    id: 'plan',
    label: 'Plan',
    defaultVisible: true,
    tdClass: 'min-w-[190px] max-w-[220px] whitespace-normal font-medium text-[#132c39]',
    skeleton: () => <div className="h-4 w-40 rounded bg-[#dfe8ec]" />,
    render: (record) => record.product_name || record.plan_name || '—',
  },
  {
    id: 'paid',
    label: 'Paid',
    defaultVisible: true,
    skeleton: () => (
      <>
        <div className="h-4 w-16 rounded bg-[#dfe8ec]" />
        <div className="mt-1.5 h-3 w-20 rounded bg-[#eff4f6]" />
      </>
    ),
    render: (record) => (
      <>
        <p className="font-semibold text-[#132c39]">{formatMoney(record.paid_amount)}</p>
        {record.original_plan_price != null && (
          <p className="mt-0.5 text-xs text-[#526974]">MRP {formatMoney(record.original_plan_price)}</p>
        )}
      </>
    ),
  },
  {
    id: 'discount',
    label: 'Discount',
    defaultVisible: true,
    tdClass: 'text-[#526974]',
    skeleton: () => <div className="h-4 w-14 rounded bg-[#eff4f6]" />,
    render: (record) => formatMoney(record.discount_amount),
  },
  {
    id: 'payment_date',
    label: 'Payment date',
    defaultVisible: true,
    skeleton: () => (
      <>
        <div className="h-4 w-32 rounded bg-[#dfe8ec]" />
        <div className="mt-1.5 h-3 w-16 rounded bg-[#eff4f6]" />
      </>
    ),
    render: (record) => (
      <>
        <p className="text-[#132c39]">{formatDateTime(record.payment_date)}</p>
        {record.order_id != null && (
          <p className="mt-0.5 text-xs text-[#526974]">Order #{record.order_id}</p>
        )}
      </>
    ),
  },
  {
    id: 'start_date',
    label: 'Start date',
    defaultVisible: true,
    tdClass: 'text-[#526974]',
    skeleton: () => <div className="h-4 w-24 rounded bg-[#eff4f6]" />,
    render: (record) => formatDate(record.plan_start_date),
  },
  {
    id: 'expiry',
    label: 'End date',
    defaultVisible: true,
    tdClass: 'text-[#526974]',
    skeleton: () => <div className="h-4 w-24 rounded bg-[#eff4f6]" />,
    render: (record) => formatDate(record.plan_expiry_date),
  },
  {
    id: 'status',
    label: 'Status',
    defaultVisible: true,
    thClass: 'pr-6',
    tdClass: 'pr-6',
    skeleton: () => <div className="h-6 w-16 rounded-full bg-[#e3f6ef]" />,
    render: (record) => {
      const active = String(record.membership_status || '').toLowerCase() === 'active';
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${active ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          {record.membership_status || 'Pending'}
        </span>
      );
    },
  },
  {
    id: 'payment_id',
    label: 'Payment ID',
    defaultVisible: false,
    tdClass: 'font-mono text-xs text-[#526974]',
    skeleton: () => <div className="h-4 w-28 rounded bg-[#eff4f6]" />,
    render: (record) => record.payment_id || '—',
  },
  {
    id: 'promo_code',
    label: 'Promo code',
    defaultVisible: false,
    tdClass: 'font-mono text-xs font-semibold text-[#006e60]',
    skeleton: () => <div className="h-4 w-24 rounded bg-[#eff4f6]" />,
    render: (record) => record.promo_code || '—',
  },
  {
    id: 'plan_type',
    label: 'Plan type',
    defaultVisible: false,
    tdClass: 'text-[#526974]',
    skeleton: () => <div className="h-4 w-20 rounded bg-[#eff4f6]" />,
    render: (record) => (record.plan_type ? String(record.plan_type).replace(/_/g, ' ') : '—'),
  },
  {
    id: 'validity',
    label: 'Validity',
    defaultVisible: false,
    tdClass: 'text-[#526974]',
    skeleton: () => <div className="h-4 w-28 rounded bg-[#eff4f6]" />,
    render: (record) => {
      const months = Number(record.validity_in_months);
      const days = Number(record.validity_in_days);
      const monthText = months ? `${months} ${months === 1 ? 'Month' : 'Months'}` : '';
      const dayText = days ? `${days} ${days === 1 ? 'day' : 'days'}` : '';
      if (monthText && dayText) return `${monthText} (${dayText})`;
      return monthText || dayText || '—';
    },
  },
];

const DEFAULT_VISIBLE_IDS = ALL_COLUMNS.filter((col) => col.defaultVisible).map((col) => col.id);

export default function PromoReportTable({ records, report, busy, onDownload }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [scrollState, setScrollState] = useState({ left: false, right: false });
  const [visibleIds, setVisibleIds] = useState(DEFAULT_VISIBLE_IDS);
  const tableScrollRef = useRef(null);

  const activeColumns = useMemo(() => {
    const columnMap = new Map(ALL_COLUMNS.map((col) => [col.id, col]));
    return visibleIds.map((id) => columnMap.get(id)).filter(Boolean);
  }, [visibleIds]);

  const statusCounts = useMemo(() => {
    const active = records.filter((r) => String(r.membership_status || '').toLowerCase() === 'active').length;
    return { all: records.length, active, other: Math.max(0, records.length - active) };
  }, [records]);

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const isActive = String(record.membership_status || '').toLowerCase() === 'active';
      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter === 'other' && isActive) return false;
      if (!query) return true;
      return Object.values(record).some((value) => String(value ?? '').toLowerCase().includes(query));
    });
  }, [records, search, statusFilter]);

  const effectiveSize = pageSize === 'all' ? Math.max(visibleRecords.length, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(visibleRecords.length / effectiveSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * effectiveSize;
  const paginatedRecords = useMemo(
    () => (pageSize === 'all' ? visibleRecords : visibleRecords.slice(startIndex, startIndex + effectiveSize)),
    [effectiveSize, pageSize, startIndex, visibleRecords],
  );

  const updateScrollButtons = useCallback(() => {
    const el = tableScrollRef.current;
    if (!el) return;
    const nextLeft = el.scrollLeft > 4;
    const nextRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setScrollState((prev) => (prev.left === nextLeft && prev.right === nextRight ? prev : { left: nextLeft, right: nextRight }));
  }, []);

  useEffect(() => {
    const el = tableScrollRef.current;
    if (!el) return undefined;
    const rafId = requestAnimationFrame(updateScrollButtons);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollButtons) : null;
    observer?.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [activeColumns, paginatedRecords, updateScrollButtons]);

  function scrollTable(direction) {
    tableScrollRef.current?.scrollBy({ left: direction * 320, behavior: 'smooth' });
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]" id="payments">
      <div className="flex flex-col gap-3.5 rounded-t-2xl border-b border-slate-200/80 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900">Payments</h2>
            {report.raw && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {visibleRecords.length.toLocaleString('en-IN')} shown
              </span>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All', count: statusCounts.all },
              { id: 'active', label: 'Active', count: statusCounts.active },
              { id: 'other', label: 'Expired / Other', count: statusCounts.other },
            ].map((pill) => {
              const selected = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  onClick={() => { setStatusFilter(pill.id); setCurrentPage(1); }}
                  type="button"
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    selected
                      ? 'bg-[#132c39] text-white shadow-sm'
                      : 'bg-[#eef3f5] text-[#526974] hover:bg-[#e2eaed] hover:text-[#132c39]'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${selected ? 'bg-white/20 text-white' : 'bg-white text-slate-600'}`}>
                    {pill.count.toLocaleString('en-IN')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap xl:shrink-0">
          <label className="relative order-1 w-full sm:order-2 sm:min-w-0 sm:flex-1 xl:w-64 xl:flex-initial">
            <svg aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526974]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="6" /><path strokeLinecap="round" d="m20 20-4-4" /></svg>
            <span className="sr-only">Search payments</span>
            <input className="h-10 w-full rounded-md border border-[#b8c8ce] bg-white pl-9 pr-3 text-sm text-[#132c39] outline-none transition placeholder:text-[#7c929c] focus:border-[#006e60] focus:ring-2 focus:ring-[#bce5d8]" onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} placeholder="Search email, mobile, order…" type="search" value={search} />
          </label>
          <select
            aria-label="Rows per page"
            className="order-2 h-10 shrink-0 rounded-md border border-[#b8c8ce] bg-white px-2.5 text-sm font-semibold text-[#132c39] outline-none transition focus:border-[#006e60] focus:ring-2 focus:ring-[#bce5d8] sm:order-1"
            onChange={(event) => {
              const val = event.target.value;
              setPageSize(val === 'all' ? 'all' : Number(val));
              setCurrentPage(1);
            }}
            value={String(pageSize)}
          >
            <option value="10">10 rows</option>
            <option value="25">25 rows</option>
            <option value="50">50 rows</option>
            <option value="all">All rows</option>
          </select>
          <button
            aria-label="Export CSV"
            className="order-3 ml-auto inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-[#b8c8ce] px-3 text-sm font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:opacity-50 sm:ml-0"
            disabled={!report.raw || busy}
            onClick={onDownload}
            title="Export CSV"
            type="button"
          >
            <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" /></svg>
            <span>Export</span>
          </button>
          <div className="order-4">
            <ManageColumnsMenu
              allColumns={ALL_COLUMNS}
              onChange={setVisibleIds}
              onReset={() => setVisibleIds(DEFAULT_VISIBLE_IDS)}
              visibleIds={visibleIds}
            />
          </div>
        </div>
      </div>

      <div className="relative">
        {scrollState.left && (
          <button
            aria-label="Scroll table left"
            className="absolute left-0 top-1/2 z-20 hidden h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg bg-[#006e60] text-white shadow-md shadow-slate-900/20 transition hover:bg-[#00574c] sm:inline-flex"
            onClick={() => scrollTable(-1)}
            type="button"
          >
            <FontAwesomeIcon className="h-3.5 w-3.5" icon={faArrowLeft} />
          </button>
        )}
        {scrollState.right && (
          <button
            aria-label="Scroll table right"
            className="absolute right-0 top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-lg bg-[#006e60] text-white shadow-md shadow-slate-900/20 transition hover:bg-[#00574c] sm:inline-flex"
            onClick={() => scrollTable(1)}
            type="button"
          >
            <FontAwesomeIcon className="h-3.5 w-3.5" icon={faArrowRight} />
          </button>
        )}
        <div
          className="overflow-x-auto rounded-b-2xl"
          onScroll={updateScrollButtons}
          ref={tableScrollRef}
        >
        <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
          <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-[0.09em] text-slate-500 border-b border-slate-200/80">
            <tr>
              {activeColumns.map((col) => (
                <th className={`px-4 py-3.5 ${col.thClass || ''}`} key={col.id}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d9e2e6]">
            {busy && !report.raw && Array.from({ length: 6 }, (_, index) => (
              <tr aria-hidden="true" className="animate-pulse" key={`skeleton-${index}`}>
                {activeColumns.map((col) => (
                  <td className={`px-4 py-4 ${col.tdClass || ''}`} key={col.id}>{col.skeleton()}</td>
                ))}
              </tr>
            ))}
            {paginatedRecords.map((record, index) => (
              <tr className="transition hover:bg-[#f1faf8]" key={`${record.order_id || record.payment_id || record.user_id || 'payment'}-${startIndex + index}`}>
                {activeColumns.map((col) => (
                  <td className={`px-4 py-4 ${col.tdClass || ''}`} key={col.id}>{col.render(record, startIndex + index)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {report.raw && visibleRecords.length === 0 && (
        <p className="px-6 py-12 text-center text-sm text-[#526974]">
          {search.trim() ? 'No student payments match this search.' : 'No payments found in this report.'}
        </p>
      )}

      {report.raw && visibleRecords.length > 0 && (
        <div className="flex flex-col items-center gap-3 rounded-b-2xl border-t border-[#d9e2e6] bg-[#fafcfd] px-4 py-3.5 text-center text-xs text-[#526974] sm:flex-row sm:justify-between sm:px-6 sm:text-left sm:text-sm">
          <span>
            Showing <strong className="font-semibold text-[#132c39]">{startIndex + 1}–{Math.min(startIndex + paginatedRecords.length, visibleRecords.length)}</strong> of{' '}
            <strong className="font-semibold text-[#132c39]">{visibleRecords.length.toLocaleString('en-IN')}</strong>
          </span>

          <div className="flex items-center gap-2">
            <button
              aria-label="Previous page"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#b8c8ce] bg-white px-2.5 text-xs font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              type="button"
            >
              <FontAwesomeIcon className="h-3 w-3" icon={faChevronLeft} />
              Prev
            </button>
            <span className="px-2 text-xs font-semibold text-[#132c39] tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <button
              aria-label="Next page"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#b8c8ce] bg-white px-2.5 text-xs font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              type="button"
            >
              Next
              <FontAwesomeIcon className="h-3 w-3" icon={faChevronRight} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
