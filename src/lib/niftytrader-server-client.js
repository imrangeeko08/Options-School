import { clearNiftyTraderApiKey, getNiftyTraderApiKey } from '@/lib/niftytrader-api-key';

function getWebApiUrl() {
  const value = process.env.BASE_API_URL;
  if (!value) throw new Error('Missing server environment variable: BASE_API_URL');
  return value.replace(/\/$/, '');
}

function timeoutSignal(ms) {
  if (AbortSignal.timeout) return AbortSignal.timeout(ms);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

export async function callNiftyTraderApi(path, options = {}) {
  const usesManualApiKey = Boolean(options.apiKey);
  let apiKey = options.apiKey || await getNiftyTraderApiKey();
  let response = await sendRequest(path, apiKey, options);
  let body = await readJsonResponse(response);

  if (!usesManualApiKey && isInvalidApiKeyResponse(body)) {
    clearNiftyTraderApiKey();
    apiKey = await getNiftyTraderApiKey();
    response = await sendRequest(path, apiKey, options);
    body = await readJsonResponse(response);
  }

  return { status: response.status, body };
}

async function readJsonResponse(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return {
      result: 'Error',
      resultMessage: 'Upstream returned a non-JSON response.',
      resultData: text,
    };
  }
}

function isInvalidApiKeyResponse(body) {
  const errorCode = body?.resultData?.errorCode || body?.errorCode;
  return errorCode === 'INVALID_API_KEY' || (body?.result === 'Error' && body?.resultMessage === 'INVALID_API_KEY');
}

async function sendRequest(path, apiKey, options) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const forwardedHeaders = getForwardedHeaders(options.headers);
  const headers = {
    Accept: 'application/json',
    ...forwardedHeaders,
    platform_type: forwardedHeaders.platform_type || '1',
    'X-API-Key': apiKey,
  };

  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  return fetch(`${options.baseUrl ?? getWebApiUrl()}${normalizedPath}`, {
    redirect: 'error',
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: 'no-store',
    signal: timeoutSignal(20_000),
  });
}

function getForwardedHeaders(headers = {}) {
  const forwardedHeaders = {};
  const allowedHeaders = ['authorization', 'platform_type'];

  Object.entries(headers).forEach(([name, value]) => {
    const normalizedName = name.toLowerCase();
    if (allowedHeaders.includes(normalizedName) && value) forwardedHeaders[normalizedName] = value;
  });

  return forwardedHeaders;
}
