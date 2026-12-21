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
    <section className="overflow-hidden rounded-xl border border-[#d9e2e6] bg-white shadow-sm shadow-slate-200/30">
      <div className="flex flex-col gap-3 border-b border-[#d9e2e6] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#132c39]">{page.label}</h2>
            <span className="rounded-full bg-[#eaf0f2] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#526974]">
              Looker Studio
            </span>
          </div>
          <p className="mt-0.5 text-sm text-[#526974]">{page.description}</p>
        </div>

        <a
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-md border border-[#b8c8ce] px-3 text-sm font-semibold text-[#132c39] transition hover:bg-[#eff6f6] sm:self-auto"
          href={embedUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          Open report
          <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5h5v5m0-5L10 14M5 10v9h9" />
          </svg>
        </a>
      </div>

      <div className="relative h-[560px] overflow-x-auto bg-[#f8fafb] md:h-[720px] md:overflow-x-visible">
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
