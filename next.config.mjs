const previewCoupon = process.env.NODE_ENV === 'development' && process.env.LOCAL_PREVIEW_COUPON;

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: previewCoupon ? '.next/coupon-preview' : '.next',
  reactStrictMode: false,
  poweredByHeader: false,
  compress: true,

  // Same convention as Stockezee: Nifty API hosts and every client-used API path
  // are declared in Next config and accessed as process.env.<ENDPOINT_NAME>.
  env: {
    BASE_API_URL: 'https://webapi.niftytrader.in/webapi/',
    // BASE_API_URL: 'https://staging.niftytrader.in/webapi/',
    BASE_URL_NODE: 'https://webapi.niftytrader.in/webapi/',
    BASE_USER_ONBOARDING_URL: 'https://onboarding.niftytrader.in/webapi/',
    NIFTYTRADER_ALLOWED_ORIGINS:
      'https://dev.niftytrader.in,https://www.niftytrader.in,https://niftytrader.in,http://localhost:3000,http://localhost:3001,http://localhost:3005,https://www.stockezee.com,https://stockezee.com',

    // NiftyTrader endpoints used by the Stockezee fetchData() flow.
    PARTNER_PROMO_REPORT: 'Other/partner-promo-report',
    PARTNER_PROMO_CODE: previewCoupon || process.env.PARTNER_PROMO_CODE || 'OPTIONSCHOOL20',
  },
};

export default nextConfig;
