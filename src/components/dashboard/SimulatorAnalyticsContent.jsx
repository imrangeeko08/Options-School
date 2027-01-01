'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowRight,
  faCalendarDays,
  faChevronLeft,
  faChevronRight,
  faRotateRight,
} from '@fortawesome/free-solid-svg-icons';
import { getPartnerPaymentAttemptsReport, getPartnerSignupsReport } from '@/services';
import ManageColumnsMenu from '@/components/dashboard/ManageColumnsMenu';
import MetricCard from '@/components/dashboard/MetricCard';

const PARTNER_ID = 3;
const LEAD_SOURCE = 'option-school';
const PLAN_ID = 7;

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
];

function toYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPresetRange(presetId) {
  const today = new Date();
  const end_date = toYmd(today);
  const start = new Date(today);
  if (presetId === 'today') return { start_date: end_date, end_date };
  if (presetId === '7d') {
    start.setDate(start.getDate() - 6);
    return { start_date: toYmd(start), end_date };
  }
  if (presetId === '90d') {
    start.setDate(start.getDate() - 89);
    return { start_date: toYmd(start), end_date };
  }
  start.setDate(start.getDate() - 29);
  return { start_date: toYmd(start), end_date };
}

function formatMoney(value) {
  const num = Number(value || 0);
  const hasDecimals = Math.round(num * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
}

function formatDate(value) {
  if (!value) return '—';
  const normalized = String(value).includes('T') ? value : `${value}T00:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function formatDateTime(value) {
  if (!value) return '—';
  const str = String(value).trim();
  if (!/[T ]\d{2}:\d{2}/.test(str)) {
    return formatDate(str);
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str.replace('T', ' ');
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function formatPlanDuration(item) {
  const val = Number(item?.duration_value);
  const rawType = String(item?.duration_type || '').trim();
  if (!val || !rawType) return null;
  const base = rawType.toLowerCase().replace(/s$/, '');
  const unit = `${base.charAt(0).toUpperCase()}${base.slice(1)}${val === 1 ? '' : 's'}`;
  return `${val} ${unit}`;
}

function statusBadgeClass(value) {
  const normalized = String(value || '').toLowerCase();
  if (['paid', 'success', 'captured', 'completed', 'active', 'activated'].includes(normalized)) {
    return 'bg-[#e3f6ef] text-[#006e60] ring-1 ring-[#bce5d8]';
  }
  if (['failed', 'error', 'cancelled', 'expired'].includes(normalized)) {
    return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200';
  }
  return 'bg-[#fff4d9] text-[#986300] ring-1 ring-[#f4dfab]';
}

function downloadCsv(filename, fields, rows) {
  const escape = (val) => `"${String(val ?? '').replaceAll('"', '""')}"`;
  const csv = [fields.join(','), ...rows.map((row) => fields.map((f) => escape(row[f])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function MetricCardSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm animate-pulse">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-slate-200" />
      <div className="flex items-center justify-between gap-2">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="h-9 w-9 shrink-0 rounded-xl bg-slate-100" />
      </div>
      <div className="mt-3 h-7 w-24 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
    </div>
  );
}

export default function SimulatorAnalyticsContent() {
  const [preset, setPreset] = useState('30d');
  const [range, setRange] = useState(() => getPresetRange('30d'));
  const [customStart, setCustomStart] = useState(() => getPresetRange('30d').start_date);
  const [customEnd, setCustomEnd] = useState(() => getPresetRange('30d').end_date);
  const [showCustomModal, setShowCustomModal] = useState(false);

  const [activeSection, setActiveSection] = useState('attempts');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const attemptColumns = useMemo(
    () => [
      {
        id: 'payment_id',
        label: 'Payment ID',
        defaultVisible: true,
        thClass: 'pl-6',
        tdClass: 'pl-6 font-mono text-xs font-semibold text-[#132c39]',
        skeleton: () => <div className="h-4 w-10 rounded bg-[#eff4f6]" />,
        render: (item) => `#${item.payment_id}`,
      },
      {
        id: 'user',
        label: 'User',
        defaultVisible: true,
        skeleton: () => (
          <>
            <div className="h-4 w-28 rounded bg-[#dfe8ec]" />
            <div className="mt-1.5 h-3 w-16 rounded bg-[#eff4f6]" />
          </>
        ),
        render: (item) => (
          <>
            <p className="font-semibold text-[#132c39]">{item.name || 'Unnamed user'}</p>
            <p className="mt-0.5 text-xs text-[#526974]">ID: {item.user_id}</p>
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
        render: (item) => (
          <>
            <p className="text-[#132c39]">{item.email || '—'}</p>
            <p className="mt-0.5 text-xs font-medium text-[#526974]">{item.phone_no || '—'}</p>
          </>
        ),
      },
      {
        id: 'plan',
        label: 'Plan',
        defaultVisible: true,
        skeleton: () => <div className="h-4 w-16 rounded bg-[#dfe8ec]" />,
        render: (item) => {
          const duration = formatPlanDuration(item);
          return (
            <>
              <p className="font-medium text-[#132c39]">{item.plan_name || '—'}</p>
              {duration && <p className="mt-0.5 text-xs text-[#526974]">{duration}</p>}
            </>
          );
        },
      },
      {
        id: 'amount',
        label: 'Paid Amount',
        defaultVisible: true,
        skeleton: () => <div className="h-4 w-20 rounded bg-[#dfe8ec]" />,
        render: (item) => (
          <>
            <p className="font-semibold text-[#132c39]">{formatMoney(item.payable_amount)}</p>
            {item.coupon_code && (
              <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#006e60]">{item.coupon_code}</p>
            )}
          </>
        ),
      },
      {
        id: 'discount_amount',
        label: 'Discount',
        defaultVisible: true,
        tdClass: 'text-[#526974]',
        skeleton: () => <div className="h-4 w-12 rounded bg-[#eff4f6]" />,
        render: (item) => formatMoney(item.discount_amount || 0),
      },
      {
        id: 'created_at',
        label: 'Created & Verified',
        defaultVisible: true,
        skeleton: () => <div className="h-4 w-32 rounded bg-[#dfe8ec]" />,
        render: (item) => (
          <>
            <p className="text-[#132c39]">{formatDateTime(item.created_at)}</p>
            {item.verified_at && (
              <p className="mt-0.5 text-xs text-[#006e60]">Verified: {formatDateTime(item.verified_at)}</p>
            )}
          </>
        ),
      },
      {
        id: 'payment_status',
        label: 'Payment Status',
        defaultVisible: true,
        skeleton: () => <div className="h-6 w-16 rounded-full bg-[#eff4f6]" />,
        render: (item) => (
          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusBadgeClass(item.payment_status)}`}>
            {item.payment_status || 'pending'}
          </span>
        ),
      },
      {
        id: 'activation_status',
        label: 'Activation',
        defaultVisible: true,
        skeleton: () => <div className="h-6 w-18 rounded-full bg-[#eff4f6]" />,
        render: (item) => (
          <>
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusBadgeClass(item.activation_status)}`}>
              {item.activation_status || 'pending'}
            </span>
            {item.activation_reason && (
              <p className="mt-0.5 text-xs text-[#526974]">{item.activation_reason}</p>
            )}
          </>
        ),
      },
      {
        id: 'subscription_status',
        label: 'Subscription',
        defaultVisible: true,
        skeleton: () => <div className="h-6 w-14 rounded-full bg-[#eff4f6]" />,
        render: (item) =>
          item.subscription_status ? (
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusBadgeClass(item.subscription_status)}`}>
              {item.subscription_status}
            </span>
          ) : (
            <span className="text-[#526974]">—</span>
          ),
      },
      {
        id: 'starts_at',
        label: 'Start Date',
        defaultVisible: true,
        tdClass: 'text-[#526974]',
        skeleton: () => <div className="h-4 w-24 rounded bg-[#eff4f6]" />,
        render: (item) => formatDate(item.starts_at),
      },
      {
        id: 'ends_at',
        label: 'End Date',
        defaultVisible: true,
        tdClass: 'text-[#526974]',
        skeleton: () => <div className="h-4 w-24 rounded bg-[#eff4f6]" />,
        render: (item) => formatDate(item.ends_at),
      },
      {
        id: 'gateway_order',
        label: 'Gateway & Order',
        defaultVisible: true,
        thClass: 'pr-6',
        tdClass: 'pr-6',
        skeleton: () => (
          <>
            <div className="h-4 w-20 rounded bg-[#dfe8ec]" />
            <div className="mt-1.5 h-3 w-28 rounded bg-[#eff4f6]" />
          </>
        ),
        render: (item) => (
          <>
            <p className="capitalize text-[#132c39]">{item.gateway || '—'}</p>
            <p className="mt-0.5 font-mono text-[11px] text-[#526974]">{item.gateway_order_id || item.order_id || '—'}</p>
          </>
        ),
      },
      {
        id: 'subscription_id',
        label: 'Subscription ID',
        defaultVisible: false,
        tdClass: 'font-mono text-xs text-[#526974]',
        render: (item) => (item.subscription_id != null ? `#${item.subscription_id}` : '—'),
      },
      {
        id: 'order_id',
        label: 'Order UUID',
        defaultVisible: false,
        tdClass: 'font-mono text-xs text-[#526974]',
        render: (item) => item.order_id || '—',
      },
      {
        id: 'coupon_code',
        label: 'Coupon Code',
        defaultVisible: false,
        tdClass: 'font-mono text-xs font-semibold text-[#006e60]',
        render: (item) => item.coupon_code || '—',
      },
      {
        id: 'updated_at',
        label: 'Updated At',
        defaultVisible: false,
        tdClass: 'text-[#526974]',
        render: (item) => formatDateTime(item.updated_at),
      },
      {
        id: 'partner_name',
        label: 'Partner',
        defaultVisible: false,
        tdClass: 'text-[#526974]',
        render: (item) => item.partner_name || '—',
      },
    ],
    [],
  );
  const defaultAttemptColumnIds = useMemo(
    () => attemptColumns.filter((col) => col.defaultVisible).map((col) => col.id),
    [attemptColumns],
  );
  const [visibleAttemptColumnIds, setVisibleAttemptColumnIds] = useState(defaultAttemptColumnIds);
  const activeAttemptColumns = useMemo(() => {
    const map = new Map(attemptColumns.map((col) => [col.id, col]));
    return visibleAttemptColumnIds.map((id) => map.get(id)).filter(Boolean);
  }, [attemptColumns, visibleAttemptColumnIds]);

  const [signupsData, setSignupsData] = useState(null);
  const [attemptsData, setAttemptsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scrollState, setScrollState] = useState({ left: false, right: false });
  const requestIdRef = useRef(0);
  const tableScrollRef = useRef(null);

  const fetchReports = useCallback(async (targetRange, targetPage, targetSize) => {
    const requestId = ++requestIdRef.current;
    try {
      const [signupsRes, attemptsRes] = await Promise.all([
        getPartnerSignupsReport({
          partner_id: PARTNER_ID,
          lead_source: LEAD_SOURCE,
          start_date: targetRange.start_date,
          end_date: targetRange.end_date,
          page_number: targetPage,
          page_size: targetSize,
        }),
        getPartnerPaymentAttemptsReport({
          partner_id: PARTNER_ID,
          plan_id: PLAN_ID,
          start_date: targetRange.start_date,
          end_date: targetRange.end_date,
          page_number: targetPage,
          page_size: targetSize,
        }),
      ]);

      if (requestId !== requestIdRef.current) return;

      if (!signupsRes?.status && !attemptsRes?.status) {
        throw new Error(attemptsRes?.message || signupsRes?.message || 'Unable to load Option Simulator reports.');
      }

      if (signupsRes?.status) setSignupsData(signupsRes.data);
      if (attemptsRes?.status) setAttemptsData(attemptsRes.data);
      if (!signupsRes?.status && signupsRes?.message && signupsRes.message !== 'Data Not Found.') {
        setError(`Signups API: ${signupsRes.message}`);
      } else if (!attemptsRes?.status && attemptsRes?.message && attemptsRes.message !== 'Data Not Found.') {
        setError(`Payment Attempts API: ${attemptsRes.message}`);
      } else {
        setError('');
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(err?.message || 'Unable to load Option Simulator analytics right now.');
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    Promise.all([
      getPartnerSignupsReport({
        partner_id: PARTNER_ID,
        lead_source: LEAD_SOURCE,
        start_date: range.start_date,
        end_date: range.end_date,
        page_number: pageNumber,
        page_size: pageSize,
      }),
      getPartnerPaymentAttemptsReport({
        partner_id: PARTNER_ID,
        plan_id: PLAN_ID,
        start_date: range.start_date,
        end_date: range.end_date,
        page_number: pageNumber,
        page_size: pageSize,
      }),
    ])
      .then(([signupsRes, attemptsRes]) => {
        if (requestId !== requestIdRef.current) return;
        if (!signupsRes?.status && !attemptsRes?.status) {
          throw new Error(attemptsRes?.message || signupsRes?.message || 'Unable to load Option Simulator reports.');
        }
        if (signupsRes?.status) setSignupsData(signupsRes.data);
        if (attemptsRes?.status) setAttemptsData(attemptsRes.data);
        if (!signupsRes?.status && signupsRes?.message && signupsRes.message !== 'Data Not Found.') {
          setError(`Signups API: ${signupsRes.message}`);
        } else if (!attemptsRes?.status && attemptsRes?.message && attemptsRes.message !== 'Data Not Found.') {
          setError(`Payment Attempts API: ${attemptsRes.message}`);
        } else {
          setError('');
        }
      })
      .catch((err) => {
        if (requestId === requestIdRef.current) {
          setError(err?.message || 'Unable to load Option Simulator analytics right now.');
        }
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setLoading(false);
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, [pageNumber, pageSize, range.end_date, range.start_date]);

  const signupItems = useMemo(() => signupsData?.items || [], [signupsData]);
  const attemptItems = useMemo(() => attemptsData?.items || [], [attemptsData]);
  const hasLoadedOnce = Boolean(signupsData || attemptsData);

  const attemptMetrics = useMemo(() => {
    let paidCount = 0;
    let paidAmount = 0;
    let pendingCount = 0;
    let payableTotal = 0;
    for (const item of attemptItems) {
      const pStatus = String(item.payment_status || '').toLowerCase();
      const amount = Number(item.payable_amount || 0);
      payableTotal += amount;
      if (['paid', 'success', 'captured', 'completed'].includes(pStatus)) {
        paidCount += 1;
        paidAmount += amount;
      } else {
        pendingCount += 1;
      }
    }
    return { paidCount, paidAmount, pendingCount, payableTotal };
  }, [attemptItems]);

  const filteredAttempts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attemptItems.filter((item) => {
      const pStatus = String(item.payment_status || '').toLowerCase();
      if (statusFilter === 'paid' && !['paid', 'success', 'captured', 'completed'].includes(pStatus)) return false;
      if (statusFilter === 'pending' && pStatus !== 'pending') return false;
      if (statusFilter === 'failed' && !['failed', 'error', 'cancelled'].includes(pStatus)) return false;
      if (!q) return true;
      return Object.values(item).some((v) => String(v ?? '').toLowerCase().includes(q));
    });
  }, [attemptItems, search, statusFilter]);

  const filteredSignups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return signupItems;
    return signupItems.filter((item) => Object.values(item).some((v) => String(v ?? '').toLowerCase().includes(q)));
  }, [signupItems, search]);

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
  }, [activeSection, filteredAttempts, filteredSignups, visibleAttemptColumnIds, updateScrollButtons]);

  function handlePresetChange(presetId) {
    const nextRange = getPresetRange(presetId);
    setPreset(presetId);
    setRange(nextRange);
    setCustomStart(nextRange.start_date);
    setCustomEnd(nextRange.end_date);
    setPageNumber(1);
    setLoading(true);
  }

  function handleApplyCustomDates(e) {
    e.preventDefault();
    if (!customStart || !customEnd) return;
    const start_date = customStart <= customEnd ? customStart : customEnd;
    const end_date = customStart <= customEnd ? customEnd : customStart;
    setPreset('custom');
    setRange({ start_date, end_date });
    setPageNumber(1);
    setShowCustomModal(false);
    setLoading(true);
  }

  function handleRefresh() {
    setLoading(true);
    fetchReports(range, pageNumber, pageSize);
  }

  function handleExport() {
    if (activeSection === 'attempts') {
      downloadCsv(
        `option-simulator-payment-attempts-${range.start_date}-to-${range.end_date}.csv`,
        ['payment_id', 'order_id', 'gateway_order_id', 'user_id', 'name', 'email', 'phone_no', 'plan_name', 'gateway', 'coupon_code', 'discount_amount', 'payable_amount', 'payment_status', 'activation_status', 'activation_reason', 'subscription_status', 'starts_at', 'ends_at', 'created_at'],
        filteredAttempts,
      );
    } else {
      downloadCsv(
        `option-simulator-signups-${range.start_date}-to-${range.end_date}.csv`,
        ['user_id', 'name', 'email', 'phone_no', 'lead_source', 'signup_at'],
        filteredSignups,
      );
    }
  }

  const activeTotalRecords = activeSection === 'attempts'
    ? (attemptsData?.total_records ?? filteredAttempts.length)
    : (signupsData?.total_records ?? filteredSignups.length);
  const activeTotalPages = activeSection === 'attempts'
    ? Math.max(1, Number(attemptsData?.total_pages || 1))
    : Math.max(1, Number(signupsData?.total_pages || 1));

  return (
    <div className="space-y-6 pb-8">
      {/* Top Control Header */}
      <section className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:gap-4 sm:px-6 sm:py-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-[#132c39] sm:text-2xl">
            Option Simulator Analytics
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Partner signups &amp; payment attempts for Option Simulator ({formatShortDate(range.start_date)} – {formatShortDate(range.end_date)}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
          <div className="inline-flex items-center rounded-lg border border-[#d9e2e6] bg-[#f3f6f7] p-1">
            {DATE_PRESETS.map((p) => {
              const active = preset === p.id;
              return (
                <button
                  key={p.id}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                    active ? 'bg-[#006e60] text-white shadow-sm' : 'text-[#526974] hover:text-[#132c39]'
                  }`}
                  onClick={() => handlePresetChange(p.id)}
                  type="button"
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <button
            className={`inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold shadow-sm shadow-slate-200/30 transition ${
              preset === 'custom'
                ? 'border-[#006e60] bg-[#e3f6ef] text-[#006e60] ring-1 ring-[#bce5d8]'
                : 'border-[#b8c8ce] bg-white text-[#132c39] hover:bg-[#eff6f6]'
            }`}
            onClick={() => setShowCustomModal(true)}
            type="button"
          >
            <FontAwesomeIcon className="h-3.5 w-3.5 text-[#006e60]" icon={faCalendarDays} />
            <span>
              {preset === 'custom'
                ? `${formatShortDate(range.start_date)} – ${formatShortDate(range.end_date)}`
                : 'Select date'}
            </span>
          </button>

          <button
            aria-label="Refresh simulator analytics"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#b8c8ce] bg-white px-3.5 text-xs font-semibold text-[#132c39] shadow-sm shadow-slate-200/30 transition hover:bg-[#eff6f6] disabled:cursor-wait disabled:opacity-60"
            disabled={loading}
            onClick={handleRefresh}
            type="button"
          >
            <FontAwesomeIcon className={`h-3.5 w-3.5 text-[#006e60] ${loading ? 'animate-spin' : ''}`} icon={faRotateRight} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* Custom Date Modal */}
      {showCustomModal && (
        <div
          aria-label="Select custom date range"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#132c39]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setShowCustomModal(false)}
          role="dialog"
        >
          <form
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleApplyCustomDates}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#132c39]">
                  <FontAwesomeIcon className="h-4 w-4 text-[#006e60]" icon={faCalendarDays} />
                  Select Custom Date Range
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Filter Option Simulator signups &amp; payment attempts by date.
                </p>
              </div>
              <button
                aria-label="Close date picker"
                className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                onClick={() => setShowCustomModal(false)}
                type="button"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-semibold text-[#132c39]">
                <span>From date</span>
                <input
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-[#132c39] outline-none focus:border-[#006e60] focus:bg-white focus:ring-2 focus:ring-[#bce5d8]"
                  max={customEnd}
                  onChange={(e) => setCustomStart(e.target.value)}
                  required
                  type="date"
                  value={customStart}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-semibold text-[#132c39]">
                <span>To date</span>
                <input
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-[#132c39] outline-none focus:border-[#006e60] focus:bg-white focus:ring-2 focus:ring-[#bce5d8]"
                  min={customStart}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  required
                  type="date"
                  value={customEnd}
                />
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                className="rounded-lg border border-[#b8c8ce] bg-white px-4 py-2 text-xs font-semibold text-[#132c39] transition hover:bg-[#eff6f6]"
                onClick={() => setShowCustomModal(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-[#006e60] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#00574c]"
                type="submit"
              >
                Apply Date Range
              </button>
            </div>
          </form>
        </div>
      )}

      {loading && hasLoadedOnce && (
        <div
          aria-label="Refreshing Option Simulator data"
          aria-live="polite"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#132c39]/15 backdrop-blur-[1.5px]"
          role="status"
        >
          <div className="flex items-center gap-3 rounded-xl border border-[#d9e2e6] bg-white px-5 py-3.5 shadow-xl shadow-slate-900/10">
            <FontAwesomeIcon className="h-4 w-4 animate-spin text-[#006e60]" icon={faRotateRight} />
            <span className="text-sm font-semibold text-[#132c39]">Refreshing data…</span>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>{error}</span>
          <button
            className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            onClick={handleRefresh}
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {loading && !hasLoadedOnce ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <MetricCard
            accent="teal"
            caption={`Lead source: ${LEAD_SOURCE}`}
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>}
            label="Total signups"
            value={Number(signupsData?.total_records || 0).toLocaleString('en-IN')}
          />
          <MetricCard
            accent="sea"
            caption={`Plan ID ${PLAN_ID} · Partner ID ${PARTNER_ID}`}
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3z" /></svg>}
            label="Payment attempts"
            value={Number(attemptsData?.total_records || 0).toLocaleString('en-IN')}
          />
          <MetricCard
            accent="sky"
            caption={`Collected: ${formatMoney(attemptMetrics.paidAmount)}`}
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m8 12 2.5 2.5L16 9" /><circle cx="12" cy="12" r="9" /></svg>}
            label="Paid attempts"
            value={attemptMetrics.paidCount.toLocaleString('en-IN')}
          />
          <MetricCard
            accent="amber"
            caption={`Attempted value: ${formatMoney(attemptMetrics.payableTotal)}`}
            icon={<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" /></svg>}
            label="Pending / Failed"
            value={attemptMetrics.pendingCount.toLocaleString('en-IN')}
          />
        </dl>
      )}

      {/* Data Table Card */}
      <section className="rounded-2xl border border-[#d9e2e6] bg-white shadow-sm shadow-slate-200/30">
        <div className="flex flex-col gap-4 rounded-t-2xl border-b border-[#d9e2e6] px-5 py-5 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-[#d9e2e6] bg-[#f3f6f7] p-1" role="tablist">
              <button
                aria-selected={activeSection === 'attempts'}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  activeSection === 'attempts' ? 'bg-[#006e60] text-white shadow-sm' : 'text-[#526974] hover:text-[#132c39]'
                }`}
                onClick={() => {
                  setActiveSection('attempts');
                  setPageNumber(1);
                }}
                role="tab"
                type="button"
              >
                Payment Attempts ({Number(attemptsData?.total_records || 0).toLocaleString('en-IN')})
              </button>
              <button
                aria-selected={activeSection === 'signups'}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  activeSection === 'signups' ? 'bg-[#006e60] text-white shadow-sm' : 'text-[#526974] hover:text-[#132c39]'
                }`}
                onClick={() => {
                  setActiveSection('signups');
                  setPageNumber(1);
                }}
                role="tab"
                type="button"
              >
                Signups ({Number(signupsData?.total_records || 0).toLocaleString('en-IN')})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <label className="relative w-full sm:w-64">
              <svg aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526974]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="6" /><path strokeLinecap="round" d="m20 20-4-4" /></svg>
              <input
                className="h-10 w-full rounded-md border border-[#b8c8ce] bg-white pl-9 pr-3 text-sm text-[#132c39] outline-none transition placeholder:text-[#7c929c] focus:border-[#006e60] focus:ring-2 focus:ring-[#bce5d8]"
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone, order…"
                type="search"
                value={search}
              />
            </label>

            {activeSection === 'attempts' && (
              <select
                aria-label="Filter payment status"
                className="h-10 rounded-md border border-[#b8c8ce] bg-white px-2.5 text-sm font-semibold text-[#132c39] outline-none focus:border-[#006e60]"
                onChange={(e) => setStatusFilter(e.target.value)}
                value={statusFilter}
              >
                <option value="all">All status</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            )}

            <select
              aria-label="Page size"
              className="h-10 rounded-md border border-[#b8c8ce] bg-white px-2.5 text-sm font-semibold text-[#132c39] outline-none focus:border-[#006e60]"
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPageNumber(1);
                setLoading(true);
              }}
              value={String(pageSize)}
            >
              <option value="10">10 rows</option>
              <option value="25">25 rows</option>
              <option value="50">50 rows</option>
            </select>

            <button
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#b8c8ce] px-3 text-sm font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:opacity-50"
              disabled={loading || (activeSection === 'attempts' ? filteredAttempts.length === 0 : filteredSignups.length === 0)}
              onClick={handleExport}
              type="button"
            >
              <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" /></svg>
              <span>Export</span>
            </button>

            {activeSection === 'attempts' && (
              <ManageColumnsMenu
                allColumns={attemptColumns}
                onChange={setVisibleAttemptColumnIds}
                onReset={() => setVisibleAttemptColumnIds(defaultAttemptColumnIds)}
                visibleIds={visibleAttemptColumnIds}
              />
            )}
          </div>
        </div>

        <div className="relative">
          {scrollState.left && (
            <button
              aria-label="Scroll table left"
              className="absolute left-0 top-1/2 z-20 inline-flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg bg-[#006e60] text-white shadow-md shadow-slate-900/20 transition hover:bg-[#00574c]"
              onClick={() => tableScrollRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
              type="button"
            >
              <FontAwesomeIcon className="h-3.5 w-3.5" icon={faArrowLeft} />
            </button>
          )}
          {scrollState.right && (
            <button
              aria-label="Scroll table right"
              className="absolute right-0 top-1/2 z-20 inline-flex h-8 w-8 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-lg bg-[#006e60] text-white shadow-md shadow-slate-900/20 transition hover:bg-[#00574c]"
              onClick={() => tableScrollRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
              type="button"
            >
              <FontAwesomeIcon className="h-3.5 w-3.5" icon={faArrowRight} />
            </button>
          )}

          <div className="overflow-x-auto" onScroll={updateScrollButtons} ref={tableScrollRef}>
            {activeSection === 'attempts' ? (
              <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
                <thead className="bg-[#eaf0f2] text-[11px] font-bold uppercase tracking-[0.11em] text-[#526974]">
                  <tr>
                    {activeAttemptColumns.map((col) => (
                      <th className={`px-4 py-3.5 ${col.thClass || ''}`} key={col.id}>{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e2e6]">
                  {loading && !hasLoadedOnce && Array.from({ length: 6 }, (_, index) => (
                    <tr aria-hidden="true" className="animate-pulse" key={`attempt-skeleton-${index}`}>
                      {activeAttemptColumns.map((col) => (
                        <td className={`px-4 py-4 ${col.tdClass || ''}`} key={col.id}>
                          {col.skeleton ? col.skeleton() : <div className="h-4 w-20 rounded bg-[#eff4f6]" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {filteredAttempts.map((item) => (
                    <tr className="transition hover:bg-[#f1faf8]" key={item.order_id || item.payment_id}>
                      {activeAttemptColumns.map((col) => (
                        <td className={`px-4 py-4 ${col.tdClass || ''}`} key={col.id}>{col.render(item)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
                <thead className="bg-[#eaf0f2] text-[11px] font-bold uppercase tracking-[0.11em] text-[#526974]">
                  <tr>
                    <th className="px-4 py-3.5 pl-6">User</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">Lead Source</th>
                    <th className="px-6 py-3.5">Signup At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e2e6]">
                  {loading && !hasLoadedOnce && Array.from({ length: 6 }, (_, index) => (
                    <tr aria-hidden="true" className="animate-pulse" key={`signup-skeleton-${index}`}>
                      <td className="px-4 py-4 pl-6">
                        <div className="h-4 w-28 rounded bg-[#dfe8ec]" />
                        <div className="mt-1.5 h-3 w-16 rounded bg-[#eff4f6]" />
                      </td>
                      <td className="px-4 py-4"><div className="h-4 w-36 rounded bg-[#dfe8ec]" /></td>
                      <td className="px-4 py-4"><div className="h-4 w-24 rounded bg-[#eff4f6]" /></td>
                      <td className="px-4 py-4"><div className="h-6 w-24 rounded-full bg-[#eff4f6]" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-32 rounded bg-[#eff4f6]" /></td>
                    </tr>
                  ))}
                  {filteredSignups.map((item) => (
                    <tr className="transition hover:bg-[#f1faf8]" key={`${item.user_id}-${item.signup_at}`}>
                      <td className="px-4 py-4 pl-6">
                        <p className="font-semibold text-[#132c39]">{item.name || 'Unnamed user'}</p>
                        <p className="mt-0.5 text-xs text-[#526974]">ID: {item.user_id}</p>
                      </td>
                      <td className="px-4 py-4 text-[#132c39]">{item.email || '—'}</td>
                      <td className="px-4 py-4 font-medium text-[#526974]">{item.phone_no || '—'}</td>
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-full bg-[#e3f6ef] px-2.5 py-0.5 text-xs font-semibold text-[#006e60] ring-1 ring-[#bce5d8]">
                          {item.lead_source || LEAD_SOURCE}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[#526974]">{formatDateTime(item.signup_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {!loading && (activeSection === 'attempts' ? filteredAttempts.length === 0 : filteredSignups.length === 0) && (
          <p className="px-6 py-12 text-center text-sm text-[#526974]">
            {search.trim() || statusFilter !== 'all'
              ? 'No matching records found for this filter.'
              : `No ${activeSection === 'attempts' ? 'payment attempts' : 'signups'} found for this date range.`}
          </p>
        )}

        <div className="flex flex-col gap-3 rounded-b-2xl border-t border-[#d9e2e6] bg-[#fafcfd] px-5 py-3.5 text-sm text-[#526974] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            Total records: <strong className="font-semibold text-[#132c39]">{Number(activeTotalRecords).toLocaleString('en-IN')}</strong>
          </span>

          <div className="flex items-center gap-2">
            <button
              aria-label="Previous page"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#b8c8ce] bg-white px-2.5 text-xs font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
              disabled={pageNumber <= 1 || loading}
              onClick={() => {
                setPageNumber((p) => Math.max(1, p - 1));
                setLoading(true);
              }}
              type="button"
            >
              <FontAwesomeIcon className="h-3 w-3" icon={faChevronLeft} />
              Prev
            </button>
            <span className="px-2 text-xs font-semibold text-[#132c39] tabular-nums">
              Page {pageNumber} of {activeTotalPages}
            </span>
            <button
              aria-label="Next page"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#b8c8ce] bg-white px-2.5 text-xs font-semibold text-[#132c39] transition hover:bg-[#eff6f6] disabled:cursor-not-allowed disabled:opacity-45"
              disabled={pageNumber >= activeTotalPages || loading}
              onClick={() => {
                setPageNumber((p) => Math.min(activeTotalPages, p + 1));
                setLoading(true);
              }}
              type="button"
            >
              Next
              <FontAwesomeIcon className="h-3 w-3" icon={faChevronRight} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
