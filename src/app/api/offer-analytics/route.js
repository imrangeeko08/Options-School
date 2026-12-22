export const dynamic = 'force-dynamic';

const DEFAULT_BACKEND_BASE = 'http://localhost:5001';

export async function GET(request) {
  try {
    const incomingUrl = new URL(request.url);
    const preset = incomingUrl.searchParams.get('preset') || '30d';
    const pagePath = incomingUrl.searchParams.get('page_path') || '/option-school-offer';
    const host = incomingUrl.searchParams.get('host') || 'www.niftytrader.in';
    const refresh = incomingUrl.searchParams.get('refresh') === '1' ? '1' : '';
    const startDate = incomingUrl.searchParams.get('startDate') || '';
    const endDate = incomingUrl.searchParams.get('endDate') || '';

    const base = (process.env.OFFER_ANALYTICS_API_URL || DEFAULT_BACKEND_BASE).replace(/\/$/, '');
    const upstreamParams = new URLSearchParams({
      page_path: pagePath,
      host,
    });

    if (startDate && endDate) {
      upstreamParams.set('startDate', startDate);
      upstreamParams.set('endDate', endDate);
    } else {
      upstreamParams.set('preset', preset);
    }
    if (refresh) upstreamParams.set('refresh', '1');

    const res = await fetch(`${base}/admin/api/niftytrader-analytics/offer-analytics?${upstreamParams.toString()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const data = await res.json();
    return Response.json(data, {
      status: res.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return Response.json(
      {
        status: 0,
        message: error?.message || 'Unable to connect to Offer Analytics API (port 5001)',
        data: null,
      },
      { status: 502 },
    );
  }
}
