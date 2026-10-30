export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://battlebyte.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/sign-in", "/sign-up"],
        disallow: ["/dashboard/", "/admin/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
