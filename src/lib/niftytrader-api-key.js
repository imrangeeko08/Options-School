let cachedApiKey = null;
let cachedExpiryUtcMs = 0;
let pendingKeyRequest = null;

const REFRESH_BEFORE_EXPIRY_MS = 30_000;
const BOOTSTRAP_SECRET_PLACEHOLDER = 'PUT_ROTATED_BOOTSTRAP_SECRET_HERE';
const DAILY_API_KEY_PLACEHOLDER = 'PUT_GENERATED_DAILY_API_KEY_HERE';
const DAILY_API_KEY_DATE_PLACEHOLDER = 'YYYY-MM-DD';

function getOnboardingApiUrl() {
  const onboardingUrl = process.env.BASE_USER_ONBOARDING_URL;
  if (!onboardingUrl) throw new Error('Missing server environment variable: BASE_USER_ONBOARDING_URL');
  return onboardingUrl.replace(/\/webapi\/?$/, '').replace(/\/$/, '');
}

function timeoutSignal(ms) {
  if (AbortSignal.timeout) return AbortSignal.timeout(ms);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

export async function getNiftyTraderApiKey() {
  const manualDailyApiKey = getManualDailyApiKey();
  if (manualDailyApiKey) return manualDailyApiKey;

  const now = Date.now();
  if (cachedApiKey && now < cachedExpiryUtcMs - REFRESH_BEFORE_EXPIRY_MS) return cachedApiKey;
  if (pendingKeyRequest) return pendingKeyRequest;

  pendingKeyRequest = requestApiKeyFromOnboarding();
  try {
    return await pendingKeyRequest;
  } finally {
    pendingKeyRequest = null;
  }
}

function getManualDailyApiKey() {
  const value = process.env.NIFTYTRADER_DAILY_API_KEY;
  if (!value || value === DAILY_API_KEY_PLACEHOLDER) return null;
  validateManualDailyApiKeyDate();
  return value.trim();
}

function validateManualDailyApiKeyDate() {
  const configuredDate = process.env.NIFTYTRADER_DAILY_API_KEY_DATE_IST;
  if (!configuredDate || configuredDate === DAILY_API_KEY_DATE_PLACEHOLDER) return;

  const expectedDate = getCurrentIstKeyCycleDate();
  if (configuredDate !== expectedDate) {
    throw new Error(
      `NIFTYTRADER_DAILY_API_KEY_DATE_IST must be updated to ${expectedDate} after the 06:30 IST key cycle.`,
    );
  }
}

function getCurrentIstKeyCycleDate() {
  const istParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .formatToParts(new Date())
    .reduce((parts, part) => {
      if (part.type !== 'literal') parts[part.type] = part.value;
      return parts;
    }, {});

  const dateUtc = Date.UTC(Number(istParts.year), Number(istParts.month) - 1, Number(istParts.day));
  const isBeforeKeyCycle = Number(istParts.hour) < 6 || (Number(istParts.hour) === 6 && Number(istParts.minute) < 30);
  const keyDateUtc = isBeforeKeyCycle ? dateUtc - 24 * 60 * 60 * 1000 : dateUtc;

  return new Date(keyDateUtc).toISOString().slice(0, 10);
}

async function requestApiKeyFromOnboarding() {
  const bootstrapSecret = process.env.SSR_BOOTSTRAP_SECRET;
  if (!bootstrapSecret || bootstrapSecret === BOOTSTRAP_SECRET_PLACEHOLDER) {
    throw new Error('SSR_BOOTSTRAP_SECRET is missing or still a placeholder value.');
  }

  const response = await fetch(`${getOnboardingApiUrl()}/api/api-key`, {
    method: 'GET',
    headers: { Accept: 'application/json', 'X-SSR-Secret': bootstrapSecret },
    cache: 'no-store',
    signal: timeoutSignal(10_000),
  });

  if (!response.ok) throw new Error(`Onboarding API returned HTTP ${response.status}`);

  const body = await response.json();
  const isSuccess = body?.result === 'Success' || body?.result === 1 || body?.result === true;
  const resultData = body?.resultData;

  if (!isSuccess || !resultData?.apiKey || !resultData?.expiresAtUtc) {
    throw new Error(body?.resultMessage || 'Onboarding did not return an API key.');
  }

  const expiryUtcMs = Date.parse(resultData.expiresAtUtc);
  if (!Number.isFinite(expiryUtcMs) || expiryUtcMs <= Date.now()) {
    throw new Error('Onboarding returned an invalid API-key expiry.');
  }

  cachedApiKey = resultData.apiKey;
  cachedExpiryUtcMs = expiryUtcMs;
  return cachedApiKey;
}

export function clearNiftyTraderApiKey() {
  cachedApiKey = null;
  cachedExpiryUtcMs = 0;
}
