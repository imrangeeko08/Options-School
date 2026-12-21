import { notFound } from 'next/navigation';
import TrafficAnalyticsEmbed from '@/components/dashboard/TrafficAnalyticsEmbed';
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

  return (
    <div className="pb-8">
      <section className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#132c39] sm:text-3xl">Analytics · {page.label}</h1>
        <p className="mt-2 text-sm text-[#526974]">{page.description}</p>
      </section>

      <TrafficAnalyticsEmbed page={page} />
    </div>
  );
}
