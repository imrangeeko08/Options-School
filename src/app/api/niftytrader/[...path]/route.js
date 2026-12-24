import { callNiftyTraderApi } from '@/lib/niftytrader-server-client';
import { validateSameOriginRequest } from '@/lib/validate-same-origin-request';

const ALLOWED_METHODS = ['GET', 'POST'];
export const dynamic = 'force-dynamic';

// In-memory cache + in-flight deduplication for the partner promo report
// Cuts repeated load latency from seconds down to ~2ms
const REPORT_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes fresh
const REPORT_STALE_TTL_MS = 10 * 60 * 1000; // up to 10 min stale fallback on upstream error
const reportCache = new Map();
const inFlightRequests = new Map();

async function fetchPartnerReportCached(apiPath, forceRefresh = false) {
  const now = Date.now();
  const cached = reportCache.get(apiPath);

  if (!forceRefresh && cached && now - cached.ts < REPORT_CACHE_TTL_MS) {
    return {
      ...cached.result,
      cacheStatus: 'HIT',
      fetchedAt: cached.ts,
      expiresAt: cached.ts + REPORT_CACHE_TTL_MS,
    };
  }

  // Deduplicate concurrent requests so two tabs don't hit upstream twice
  if (!forceRefresh && inFlightRequests.has(apiPath)) {
    const shared = await inFlightRequests.get(apiPath);
    const ts = shared.fetchedAt || Date.now();
    return {
      ...shared,
      cacheStatus: 'DEDUP',
      fetchedAt: ts,
      expiresAt: ts + REPORT_CACHE_TTL_MS,
    };
  }

  const promise = callNiftyTraderApi(apiPath, { method: 'GET', headers: {} })
    .then((result) => {
      const ts = Date.now();
      if (result.status >= 200 && result.status < 300) {
        reportCache.set(apiPath, { ts, result });
      }
      return { ...result, fetchedAt: ts, expiresAt: ts + REPORT_CACHE_TTL_MS };
    })
    .finally(() => {
      inFlightRequests.delete(apiPath);
    });

  inFlightRequests.set(apiPath, promise);

  try {
    const result = await promise;
    return { ...result, cacheStatus: 'MISS' };
  } catch (error) {
    // Serve stale data instead of failing hard if upstream times out
    if (cached && now - cached.ts < REPORT_STALE_TTL_MS) {
      return {
        ...cached.result,
        cacheStatus: 'STALE',
        fetchedAt: cached.ts,
        expiresAt: cached.ts + REPORT_CACHE_TTL_MS,
      };
    }
    throw error;
  }
}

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
    const reqSearchParams = new URL(request.url).searchParams;
    const forceRefresh = reqSearchParams.get('refresh') === '1';
    const requestedPromo = reqSearchParams.get('promo_code')?.trim();
    const allowedPromoCodes = String(process.env.PARTNER_PROMO_CODES || process.env.PARTNER_PROMO_CODE || 'OPTIONSCHOOL20')
      .split(',')
      .map((code) => code.trim())
      .filter(Boolean);
    const activePromoCode = requestedPromo && allowedPromoCodes.includes(requestedPromo)
      ? requestedPromo
      : process.env.PARTNER_PROMO_CODE;
    const query = isPartnerReport
      ? new URLSearchParams({ promo_code: activePromoCode })
      : reqSearchParams;
    const apiPath = buildApiPath(path, query);
    const body = request.method === 'GET' ? undefined : await request.json().catch(() => ({}));

    const apiResult = isPartnerReport
      ? await fetchPartnerReportCached(apiPath, forceRefresh)
      : await callNiftyTraderApi(apiPath, {
          method: request.method,
          body,
          headers: Object.fromEntries(request.headers),
          apiKey: request.headers.get('x-api-key') || undefined,
        });

    return Response.json(
      isPartnerReport && apiResult.body && typeof apiResult.body === 'object'
        ? {
            ...apiResult.body,
            cache_meta: {
              cached: apiResult.cacheStatus === 'HIT',
              fetched_at: apiResult.fetchedAt || Date.now(),
              expires_at: apiResult.expiresAt || Date.now() + REPORT_CACHE_TTL_MS,
            },
          }
        : apiResult.body,
      {
        status: apiResult.status,
        headers: {
          'Cache-Control': 'no-store',
          'X-Cache': apiResult.cacheStatus || 'BYPASS',
          'X-NiftyTrader-BFF': 'generic',
          'X-NiftyTrader-Upstream-Auth': 'X-API-Key proxy',
        },
      },
    );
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
