const nextConfig = {
  reactCompiler: true,

  turbopack: {},

  compress: true,

  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
  },

  logging: {
    fetches: {
      fullUrl: false,
    },
  },
};

export default nextConfig;
