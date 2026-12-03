import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const root = import.meta.dirname;

const nextConfig: NextConfig = {
  // The Docker image ships the standalone server; local builds use `next start`.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false,
  // Stops `next dev` writing AGENTS.md into the repository.
  agentRules: false,
  // Dependency advisories are enforced by `npm audit` in CI instead.
  experimental: { agentUpgrade: false },
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
