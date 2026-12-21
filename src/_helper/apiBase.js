import Axios from 'axios';
import Cookies from 'js-cookie';
import { isDesktop, isTablet } from 'react-device-detect';

const NIFTYTRADER_API_PROXY_PREFIX = '/api/niftytrader';

// Same public helper used by Stockezee. Browser requests use the Next BFF;
// server-rendered requests use the Nifty base URL directly.
export function buildBaseApiRequestUrl(url) {
  const normalizedUrl = String(url || '').replace(/^\/+/, '');

  if (typeof window === 'undefined') {
    return `${process.env.BASE_API_URL}${normalizedUrl}`;
  }

  return `${NIFTYTRADER_API_PROXY_PREFIX}/${normalizedUrl}`;
}

export function setHeader(apiKey) {
  let platformType = 1;

  if (isTablet) {
    platformType = 3;
  } else if (!isDesktop) {
    platformType = 2;
  }

  const headers = {
    headers: {
      'Content-Type': 'application/json',
      platform_type: platformType,
    },
  };

  const authToken = Cookies.get('_authToken');
  if (authToken) headers.headers.Authorization = `Bearer ${authToken}`;
  if (apiKey) headers.headers['X-API-Key'] = apiKey;

  headers.headers['is-prime'] = Cookies.get('_isPrime') === 'true' || Cookies.get('_isPrime') === true;
  return headers;
}

export function get(url, params, callback) {
  const requestConfig = setHeader();
  requestConfig.params = params;

  Axios.get(buildBaseApiRequestUrl(url), requestConfig)
    .then((response) => callback(response.data, null))
    .catch((error) => callback({}, error));
}

export function post(url, params, callback) {
  Axios.post(buildBaseApiRequestUrl(url), params, setHeader())
    .then((response) => callback(response.data, null))
    .catch((error) => callback({}, error));
}

// Main NiftyTrader function. All Nifty service functions call this—never Axios directly.
export async function fetchData(method, url, params, options = {}) {
  try {
    let response;

    if (method === 'GET') {
      const requestConfig = setHeader(options.apiKey);
      requestConfig.params = params;
      response = await Axios.get(buildBaseApiRequestUrl(url), requestConfig);
    } else {
      response = await Axios.post(buildBaseApiRequestUrl(url), params, setHeader(options.apiKey));
    }

    if (response.status !== 200) return errorResponse(response.data);
    const result = successResponse(response.data);
    return options.includeRaw ? { ...result, raw: response.data } : result;
  } catch (error) {
    if (error?.response?.status === 401) return { status: false, errorCode: 401 };
    return errorResponse({ resultMessage: error?.response?.data?.resultMessage || error?.message });
  }
}

// Kept with Stockezee's name so existing Nifty component code can be moved here unchanged.
export async function fetcher(method, url, params) {
  return fetchData(method, url, params);
}

function successResponse(response) {
  return {
    status: [1, '1', true, 'Success'].includes(response?.result),
    data: response?.resultData ?? null,
    message: response?.resultMessage ?? null,
    pagination: response?.pagination ?? null,
  };
}

function errorResponse(response) {
  return {
    status: false,
    data: response?.resultData ?? null,
    message: response?.resultMessage ?? response?.message ?? null,
  };
}
