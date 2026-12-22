import { validateSameOriginRequest } from '@/lib/validate-same-origin-request';

const ALLOWED_METHODS = ['GET', 'POST'];
export const dynamic = 'force-dynamic';

function getPortalStockBaseUrl() {
  const value = process.env.BASE_URL_PORTAL_STOCK;
  if (!value) throw new Error('Missing environment variable: BASE_URL_PORTAL_STOCK');
  return value.replace(/\/$/, '');
}

async function handler(request, context) {
  if (!ALLOWED_METHODS.includes(request.method)) {
    return Response.json(
      { status: 0, message: 'Method not allowed', data: null },
      { status: 405, headers: { Allow: ALLOWED_METHODS.join(', ') } },
    );
  }

  if (!validateSameOriginRequest(request)) {
    return Response.json(
      { status: 0, message: 'Unauthorized: You are not authorized to access this resource.', data: null },
      { status: 403 },
    );
  }

  try {
    const { path = [] } = await context.params;
    const queryString = new URL(request.url).searchParams.toString();
    const targetUrl = `${getPortalStockBaseUrl()}/${path.map(encodeURIComponent).join('/')}${queryString ? `?${queryString}` : ''}`;

    const headers = {
      Accept: 'application/json',
      platform_type: request.headers.get('platform_type') || '1',
    };
    const auth = request.headers.get('authorization');
    if (auth) headers.Authorization = auth;

    const body = request.method === 'GET' ? undefined : await request.json().catch(() => ({}));
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });

    const text = await upstream.text();
    let payload;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { status: 0, message: 'Upstream returned a non-JSON response.', data: null };
    }

    return Response.json(payload, {
      status: upstream.status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Portal-Stock-BFF': 'generic',
      },
    });
  } catch (error) {
    console.error('Portal Stock API request failed', error);
    return Response.json(
      { status: 0, message: error?.message || 'Unable to load Portal Stock API data.', data: null },
      { status: 502 },
    );
  }
}

export async function GET(request, context) {
  return handler(request, context);
}

export async function POST(request, context) {
  return handler(request, context);
}
