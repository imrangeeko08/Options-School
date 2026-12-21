# Partner Dashboard

Next.js App Router dashboard starter, written in JavaScript with Tailwind CSS.

## Start

```bash
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/dashboard`.

## Project structure

```text
src/app/                         routes, page-level composition and API proxy
src/components/                  presentational/layout components only
src/config/api-endpoints.js      every backend endpoint path in one place
src/services/                    endpoint-specific client calls
src/lib/server/                  server-only BFF proxy and request security
```

## NiftyTrader API flow

```text
Page / component
  -> src/_services/Index.js function
  -> src/_helper/apiBase.js / fetchData()
  -> /api/niftytrader/[...path] (App Router route handler)
  -> NiftyTrader backend with server-side X-API-Key
```

Set `SSR_BOOTSTRAP_SECRET` in `.env.local`. The server exchanges it for a short-lived key and refreshes the key automatically. The partner report uses `PARTNER_REPORT_BASE_URL` and `PARTNER_PROMO_REPORT` from `next.config.mjs`.

### Adding an API to a page

1. Add its backend path in `next.config.mjs` under `env`.
2. Add a named method in `src/_services/Index.js` that calls `fetchData`.
3. Export it from `src/services/index.js` and call it from the page/client component. Do not call Axios directly in UI components.

Example:

```js
// next.config.mjs
env: { SOME_NIFTY_ENDPOINT: 'Resource/some-endpoint' }

// src/_services/Index.js
export async function getSomething(params) {
  return fetchData('GET', process.env.SOME_NIFTY_ENDPOINT, params || {});
}
```

The Nifty proxy intentionally accepts `GET` and `POST`, validates same-origin calls, forwards only `authorization` and `platform_type`, applies a timeout, and never exposes the upstream API key.
# Options-School
