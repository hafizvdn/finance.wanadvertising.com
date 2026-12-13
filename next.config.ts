import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Receipts are compressed in the browser, but PDFs can be up to 2 MB.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  // Security headers for every response; the nonce CSP is set per request in proxy.ts.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Camera stays allowed for the receipt "snap photo" button.
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
      ],
    }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Gives `next dev` local emulated Cloudflare bindings (the RECEIPTS R2 bucket).
initOpenNextCloudflareForDev();
