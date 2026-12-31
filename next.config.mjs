/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  compress: true,

  env: {
    BASE_API_URL: 'https://webapi.niftytrader.in/webapi/',
    // BASE_API_URL: 'https://staging.niftytrader.in/webapi/',
    BASE_URL_NODE: 'https://webapi.niftytrader.in/webapi/',
    BASE_URL_PORTAL_STOCK: 'https://portal.stockezee.com',
    // BASE_URL_PORTAL_STOCK: 'http://localhost:5001',
    BASE_USER_ONBOARDING_URL: 'https://onboarding.niftytrader.in/webapi/',
    NIFTYTRADER_ALLOWED_ORIGINS:
      'https://dev.niftytrader.in,https://www.niftytrader.in,https://niftytrader.in,http://localhost:3000,http://localhost:3001,http://localhost:3005,https://www.stockezee.com,https://stockezee.com',

    // NiftyTrader endpoints used by the Stockezee fetchData() flow.
    PARTNER_PROMO_REPORT: 'Other/partner-promo-report',
    PARTNER_SIGNUPS_REPORT: 'partner-access/reports/signups',
    PARTNER_PAYMENT_ATTEMPTS_REPORT: 'partner-access/reports/payment-attempts',
    OFFER_ANALYTICS_DATA: 'admin/api/niftytrader-analytics/offer-analytics',
    PARTNER_PROMO_CODE: process.env.PARTNER_PROMO_CODE || 'OPTIONSCHOOL20',
    PARTNER_PROMO_CODES: process.env.PARTNER_PROMO_CODES || 'OPTIONSCHOOL20,OPTIONSCHOOL25',
  },
};

export default nextConfig;
