import type { NextConfig } from "next";

const analyticsSource = process.env.NEXT_PUBLIC_ANALYTICS_SCRIPT_URL;
const developmentEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
let analyticsOrigin = "";
let supabaseOrigin = "";
if (analyticsSource) {
  try {
    const url = new URL(analyticsSource);
    if (url.protocol === "https:") analyticsOrigin = ` ${url.origin}`;
  } catch {
    analyticsOrigin = "";
  }
}
if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
    if (url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
      supabaseOrigin = ` ${url.origin}`;
    }
  } catch {
    supabaseOrigin = "";
  }
}

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline'${developmentEval}${analyticsOrigin}; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'${supabaseOrigin}${analyticsOrigin}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`,
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
