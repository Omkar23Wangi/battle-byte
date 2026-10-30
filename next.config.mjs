/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,

  // Enable turbopack for faster dev server builds
  turbopack: {},

  // Compress responses for faster delivery
  compress: true,

  // Image optimization
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400, // 24h CDN cache for images
  },

  // Suppress non-error logs in dev for cleaner output
  logging: {
    fetches: {
      fullUrl: false,
    },
  },
};

export default nextConfig;
