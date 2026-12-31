import { fetchData, fetcherNodePortalStock } from '@/_helper/apiBase';

// NiftyTrader service functions copied with Stockezee names/signatures.
// Add a new endpoint in next.config.mjs first, then add its function here.
export async function getDerivativeSummaryData(params) {
  try {
    return await fetchData('GET', process.env.DERIVATIVE_SUMMARY_DATA, params || {});
  } catch {
    return null;
  }
}

export async function getParticipantOIData(params) {
  try {
    return await fetchData('GET', process.env.PARTICIPENT_WISE_FII_DATA, params || {});
  } catch {
    return null;
  }
}

export async function getIndexContribution(params) {
  try {
    return await fetchData('GET', process.env.INDEX_CONTRIBUTION, params || {});
  } catch {
    return null;
  }
}

export async function getIndexContributionDates(params) {
  try {
    return await fetchData('GET', process.env.INDEX_CONTRIBUTION_DATES, params || {});
  } catch {
    return null;
  }
}

export function getSitemapStocks() {
  try {
    return fetchData('GET', process.env.GET_SITEMAP_STOCKS);
  } catch {
    return null;
  }
}

export async function getAdvDecChartData(params) {
  try {
    return await fetchData('GET', process.env.ADV_DEC_CHART_DATA, params || {});
  } catch {
    return null;
  }
}

export async function getTopBrokers(params) {
  try {
    return await fetchData('GET', process.env.TOP_BROKERS, params);
  } catch {
    return null;
  }
}

export async function getGiftNiftySpotData(params) {
  try {
    return await fetchData('GET', process.env.GIFT_NIFTY_DATA, params);
  } catch {
    return null;
  }
}

export async function getFuturesContractsData(params) {
  try {
    return await fetchData('GET', process.env.FUTURES_CONTRACTS_DATA, params);
  } catch {
    return null;
  }
}

export async function getMcxOptionData(params) {
  try {
    return await fetchData('GET', process.env.MCX_OPTION_DATA, params);
  } catch {
    return null;
  }
}

export function getPartnerPromoReport(options = {}) {
  const params = { promo_code: options.promoCode || process.env.PARTNER_PROMO_CODE };
  if (options.refresh) params.refresh = '1';
  return fetchData('GET', process.env.PARTNER_PROMO_REPORT, params, { includeRaw: true });
}

export function getPartnerSignupsReport(params = {}) {
  return fetchData('GET', process.env.PARTNER_SIGNUPS_REPORT, params, { includeRaw: true });
}

export function getPartnerPaymentAttemptsReport(params = {}) {
  return fetchData('GET', process.env.PARTNER_PAYMENT_ATTEMPTS_REPORT, params, { includeRaw: true });
}

export function getOfferAnalyticsData(params = {}) {
  return fetcherNodePortalStock('GET', process.env.OFFER_ANALYTICS_DATA, params, { includeRaw: true });
}
