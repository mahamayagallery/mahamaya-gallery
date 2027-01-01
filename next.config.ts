import type { NextConfig } from "next";

const codespaceHost =
  "organic-adventure-gxv55wgpqgwx2rwj-3000.app.github.dev";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: "standalone",
  allowedDevOrigins: [codespaceHost],
  experimental: {
    serverActions: {
      allowedOrigins: [
        codespaceHost,
        "localhost:3000",
        "127.0.0.1:3000",
      ],
    },
  },
};

export default nextConfig;
