export const LOOKER_REPORT_BASE =
  'https://lookerstudio.google.com/embed/reporting/e0bbb93e-3e2f-4307-b6fb-3f89170ca617/page';

export const ANALYTICS_PAGES = [
  {
    slug: 'overview',
    href: '/analytics',
    label: 'Overview',
    pageId: 'P5rFG',
    description: 'Option School Offer · www.niftytrader.in/option-school-offer',
  },
  {
    slug: 'daily-comparison',
    href: '/analytics/daily-comparison',
    label: 'Daily comparison',
    pageId: 'p_b648k46eae',
    description: 'Yesterday compared with the day before · www.niftytrader.in/option-school-offer',
  },
  {
    slug: 'traffic-sources',
    href: '/analytics/traffic-sources',
    label: 'Traffic sources',
    pageId: 'p_uo7wwv6eae',
    description: 'Acquisition & channel breakdown · www.niftytrader.in/option-school-offer',
  },
];

export function getAnalyticsPage(slug = 'overview') {
  return ANALYTICS_PAGES.find((page) => page.slug === slug) || null;
}

export function getLookerEmbedUrl(pageId) {
  return `${LOOKER_REPORT_BASE}/${pageId}`;
}
