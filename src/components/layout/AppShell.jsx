'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ANALYTICS_PAGES } from '@/config/analytics-pages';

function SidebarNav({ pathname, onNavigate }) {
  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  const isAnalytics = pathname === '/analytics' || pathname.startsWith('/analytics/');

  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-1.5 p-4">
      <Link
        href="/dashboard"
        onClick={onNavigate}
        aria-current={isDashboard ? 'page' : undefined}
        className={`inline-flex items-center gap-3 rounded-lg px-4 py-3 text-base font-semibold transition ${
          isDashboard
            ? 'bg-[#e3f6ef] text-[#006e60] ring-1 ring-[#bce5d8]'
            : 'text-[#526974] hover:bg-[#f3f6f7] hover:text-[#132c39]'
        }`}
      >
        <svg aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
        </svg>
        <span>Dashboard</span>
      </Link>

      <div className="flex flex-col gap-1.5">
        <Link
          href="/analytics"
          onClick={onNavigate}
          aria-current={isAnalytics ? 'true' : undefined}
          className={`inline-flex items-center gap-3 rounded-lg px-4 py-3 text-base font-semibold transition ${
            isAnalytics
              ? 'bg-[#f1faf8] text-[#006e60]'
              : 'text-[#526974] hover:bg-[#f3f6f7] hover:text-[#132c39]'
          }`}
        >
          <svg aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 20V10m6 10V4m6 16v-7m4 7H2" />
          </svg>
          <span>Analytics</span>
        </Link>

        <div className="ml-4 flex flex-col gap-1 border-l border-[#d9e2e6] pl-2.5">
          {ANALYTICS_PAGES.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.slug}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center rounded-md px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#e3f6ef] text-[#006e60] ring-1 ring-[#bce5d8]'
                    : 'text-[#526974] hover:bg-[#f3f6f7] hover:text-[#132c39]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f6f7]">
      <header className="sticky top-0 z-30 border-b border-[#0c202a] bg-[#132c39] px-4 text-white sm:px-8">
        <div className="flex h-16 w-full items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/10 lg:hidden"
              onClick={() => setMobileOpen((open) => !open)}
              type="button"
            >
              <FontAwesomeIcon className="h-4 w-4" icon={mobileOpen ? faXmark : faBars} />
            </button>
            <Link className="flex items-center gap-3" href="/dashboard">
              <svg aria-hidden="true" className="h-7 w-7 text-[#52d8b3] sm:h-8 sm:w-8" fill="none" viewBox="0 0 32 32">
                <path d="M5 27V14m10 13V9m10 18V4" stroke="currentColor" strokeWidth="6" />
              </svg>
              <span>
                <span className="block text-base font-bold tracking-tight sm:text-lg">Options School</span>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8fdcca] sm:text-[10px]">Partner portal</span>
              </span>
            </Link>
          </div>
          <span className="rounded-md bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffda91] ring-1 ring-white/10">Reporting</span>
        </div>
      </header>

      <div
        aria-hidden={!mobileOpen}
        aria-label="Navigation menu"
        aria-modal={mobileOpen || undefined}
        className={`fixed inset-0 z-40 lg:hidden ${mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        role="dialog"
      >
        <div
          className={`fixed inset-0 bg-[#132c39]/50 backdrop-blur-[1px] transition-opacity duration-300 ease-out ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[82vw] flex-col border-r border-[#d9e2e6] bg-white shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-[#0c202a] bg-[#132c39] px-4 text-white">
            <span className="text-base font-bold tracking-tight">Menu</span>
            <button
              aria-label="Close menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/10"
              onClick={() => setMobileOpen(false)}
              tabIndex={mobileOpen ? 0 : -1}
              type="button"
            >
              <FontAwesomeIcon className="h-4 w-4" icon={faXmark} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <SidebarNav pathname={pathname} onNavigate={() => setMobileOpen(false)} />
          </div>
        </aside>
      </div>

      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="hidden border-r border-[#d9e2e6] bg-white lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto">
          <SidebarNav pathname={pathname} />
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-8 sm:py-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
