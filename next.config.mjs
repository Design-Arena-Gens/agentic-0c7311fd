/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ["xlsx", "string-similarity"],
  },
};

export default nextConfig;
