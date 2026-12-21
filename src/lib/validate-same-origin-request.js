export function validateSameOriginRequest(request) {
  const fetchMode = request.headers.get('sec-fetch-mode');
  const fetchDest = request.headers.get('sec-fetch-dest');
  const fetchSite = request.headers.get('sec-fetch-site');

  if (fetchMode === 'navigate' || fetchDest === 'document') return false;
  if (fetchSite && fetchSite !== 'same-origin') return false;

  const origin = request.headers.get('origin');
  if (!origin && request.method === 'GET') return true;
  if (!origin) return false;

  const allowedOrigins = (process.env.NIFTYTRADER_ALLOWED_ORIGINS || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return allowedOrigins.includes(origin);
}
