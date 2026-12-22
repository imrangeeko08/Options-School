import { notFound } from 'next/navigation';
import OfferAnalyticsDashboard from '@/components/dashboard/OfferAnalyticsDashboard';
import { ANALYTICS_PAGES, getAnalyticsPage } from '@/config/analytics-pages';

export async function generateMetadata({ params }) {
  const { tab } = await params;
  const page = getAnalyticsPage(tab);
  return {
    title: page ? `${page.label} · Analytics | Options School` : 'Analytics | Options School',
  };
}

export function generateStaticParams() {
  return ANALYTICS_PAGES.filter((page) => page.slug !== 'overview').map((page) => ({
    tab: page.slug,
  }));
}

export default async function AnalyticsTabPage({ params }) {
  const { tab } = await params;
  const page = getAnalyticsPage(tab);

  if (!page) {
    notFound();
  }

  return <OfferAnalyticsDashboard activeTab={page.slug} />;
}
