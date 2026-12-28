import type { NextConfig } from "next";
const config: NextConfig = {
  basePath: "/prospection",
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["puppeteer-core", "pg", "nodemailer"],
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Frame-Options", value: "DENY" }, { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ] }];
  },
};
export default config;
