import TrafficAnalyticsEmbed from '@/components/dashboard/TrafficAnalyticsEmbed';
import { getAnalyticsPage } from '@/config/analytics-pages';

export const metadata = {
  title: 'Analytics | Options School',
};

export default function AnalyticsPage() {
  const page = getAnalyticsPage('overview');

  return (
    <div className="pb-8">
      <section className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#132c39] sm:text-3xl">Analytics</h1>
        <p className="mt-2 text-sm text-[#526974]">{page.description}</p>
      </section>

      <TrafficAnalyticsEmbed page={page} />
    </div>
  );
}
