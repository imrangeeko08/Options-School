import { callNiftyTraderApi } from '@/lib/niftytrader-server-client';
import { validateSameOriginRequest } from '@/lib/validate-same-origin-request';

const ALLOWED_METHODS = ['GET', 'POST'];
export const dynamic = 'force-dynamic';

async function handler(request, context) {
  if (!ALLOWED_METHODS.includes(request.method)) {
    return Response.json(
      { result: 'Error', resultMessage: 'Method not allowed', resultData: null },
      { status: 405, headers: { Allow: ALLOWED_METHODS.join(', ') } },
    );
  }

  if (!validateSameOriginRequest(request)) {
    return Response.json(
      { result: 0, resultMessage: 'Unauthorized: You are not authorized to access this resource.', resultData: null },
      { status: 403 },
    );
  }

  try {
    const { path = [] } = await context.params;
    const isPartnerReport = path.join('/') === process.env.PARTNER_PROMO_REPORT;
    if (isPartnerReport && request.method !== 'GET') {
      return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    }
    const query = isPartnerReport
      ? new URLSearchParams({ promo_code: process.env.PARTNER_PROMO_CODE })
      : new URL(request.url).searchParams;
    const apiPath = buildApiPath(path, query);
    const body = request.method === 'GET' ? undefined : await request.json().catch(() => ({}));
    const apiResult = await callNiftyTraderApi(apiPath, {
      method: request.method,
      body,
      headers: isPartnerReport ? {} : Object.fromEntries(request.headers),
      baseUrl: isPartnerReport ? process.env.PARTNER_REPORT_BASE_URL : undefined,
      apiKey: isPartnerReport ? undefined : request.headers.get('x-api-key') || undefined,
    });

    return Response.json(apiResult.body, {
      status: apiResult.status,
      headers: {
        'Cache-Control': 'no-store',
        'X-NiftyTrader-BFF': 'generic',
        'X-NiftyTrader-Upstream-Auth': 'X-API-Key proxy',
      },
    });
  } catch (error) {
    console.error('NiftyTrader generic API request failed', error);
    return Response.json(
      { result: 'Error', resultMessage: error?.message || 'Unable to load NiftyTrader API data.', resultData: null },
      { status: 400 },
    );
  }
}

function buildApiPath(path, searchParams) {
  const queryString = new URLSearchParams(searchParams).toString();
  return `/${path.map(encodeURIComponent).join('/')}${queryString ? `?${queryString}` : ''}`;
}

export async function GET(request, context) {
  return handler(request, context);
}

export async function POST(request, context) {
  return handler(request, context);
}
