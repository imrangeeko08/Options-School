'use client';

import { useState } from 'react';
import { ANALYTICS_PAGES, getLookerEmbedUrl } from '@/config/analytics-pages';

function AnalyticsSkeleton() {
  return (
    <div
      aria-label="Loading analytics report"
      className="absolute inset-0 z-10 flex flex-col gap-6 bg-white p-6 sm:p-8"
      role="status"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 animate-pulse">
        <div>
          <div className="h-6 w-48 rounded bg-[#dfe8ec]" />
          <div className="mt-2 h-3.5 w-64 rounded bg-[#eff4f6]" />
        </div>
        <div className="h-10 w-44 rounded-md bg-[#eaf0f2]" />
      </div>

      <div className="grid grid-cols-2 gap-4 animate-pulse sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div className="rounded-lg border border-[#d9e2e6] p-4" key={index}>
            <div className="h-3 w-20 rounded bg-[#eff4f6]" />
            <div className="mt-3 h-8 w-16 rounded bg-[#dfe8ec]" />
          </div>
        ))}
      </div>

      <div className="grid flex-1 gap-6 animate-pulse lg:grid-cols-2">
        <div className="rounded-lg border border-[#d9e2e6] bg-[#f8fafb] p-5">
          <div className="h-4 w-28 rounded bg-[#dfe8ec]" />
          <div className="mt-4 h-56 rounded bg-[#eaf0f2]" />
        </div>
        <div className="rounded-lg border border-[#d9e2e6] bg-[#f8fafb] p-5">
          <div className="h-4 w-28 rounded bg-[#dfe8ec]" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div className="flex items-center justify-between gap-4" key={index}>
                <div className="h-3.5 w-32 rounded bg-[#dfe8ec]" />
                <div className="h-3.5 w-12 rounded bg-[#eff4f6]" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-xs font-medium text-[#526974]">Loading Looker Studio report…</p>
    </div>
  );
}

export default function TrafficAnalyticsEmbed({ page = ANALYTICS_PAGES[0] }) {
  const [loadedPageId, setLoadedPageId] = useState(null);
  const isLoaded = loadedPageId === page.pageId;
  const embedUrl = getLookerEmbedUrl(page.pageId);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-3 border-b border-slate-200/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">{page.label}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Looker Studio
            </span>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">{page.description}</p>
        </div>

        <a
          className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 sm:self-auto"
          href={embedUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          Open report
          <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5h5v5m0-5L10 14M5 10v9h9" />
          </svg>
        </a>
      </div>

      <div className="relative h-[950px] overflow-x-auto bg-white sm:h-[1150px] md:h-[1250px] md:overflow-x-visible">
        {!isLoaded && <AnalyticsSkeleton />}
        <iframe
          key={page.pageId}
          allowFullScreen
          className={`h-full w-full min-w-[820px] border-0 transition-opacity duration-200 md:min-w-0 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoadedPageId(page.pageId)}
          sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          src={embedUrl}
          title={`Option School Offer · ${page.label}`}
        />
      </div>
    </section>
  );
}
