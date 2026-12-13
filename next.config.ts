import type { NextConfig } from "next";

// Origins the application legitimately talks to. Everything else is blocked by
// the Content-Security-Policy below, which limits the blast radius of any
// injected markup even where inline scripts are still permitted.
const MUX_IMAGE = "https://image.mux.com";
const MUX_STREAM = "https://stream.mux.com";
// Mux Data (player telemetry) beacons to litix.io; the player pulls its core
// bundle from mux.com. Keep these broad so a player upgrade cannot silently
// break playback.
const MUX_DATA = "https://*.litix.io https://*.mux.com";

function contentSecurityPolicy(production: boolean) {
  // Framing: production is same-origin only. Non-production allows embedding so
  // the admin studio can be exercised inside a preview pane; the embedded login
  // path uses partitioned cookies for exactly that case.
  const frameAncestors = production ? "'self'" : "'self' https:";

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js and the theme boot script in src/app/layout.tsx rely on inline
    // script. Everything else is locked to our own origin.
    "script-src": ["'self'", "'unsafe-inline'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", MUX_IMAGE],
    "media-src": ["'self'", "blob:", MUX_STREAM],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", MUX_STREAM, MUX_IMAGE, MUX_DATA],
    "worker-src": ["'self'", "blob:"],
    "frame-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": [frameAncestors],
  };

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    const production =
      process.env.VERCEL_ENV === "production" || (!process.env.VERCEL_ENV && process.env.NODE_ENV === "production");
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "X-DNS-Prefetch-Control", value: "on" },
    ];

    // HSTS and clickjacking defences only make sense (and are only honoured)
    // over HTTPS in production. CSP_DISABLED is an escape hatch for deployments
    // that introduce an origin this policy does not yet cover.
    if (production) {
      securityHeaders.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
      securityHeaders.push({ key: "X-Frame-Options", value: "SAMEORIGIN" });
    }
    if (process.env.CSP_DISABLED !== "true") {
      securityHeaders.push({ key: "Content-Security-Policy", value: contentSecurityPolicy(production) });
    }

    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/admin/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
};
export default nextConfig;
