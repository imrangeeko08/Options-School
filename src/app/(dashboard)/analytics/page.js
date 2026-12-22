import OfferAnalyticsDashboard from '@/components/dashboard/OfferAnalyticsDashboard';

export const metadata = {
  title: 'Analytics | Options School',
};

export default function AnalyticsPage() {
  return <OfferAnalyticsDashboard activeTab="overview" />;
}
