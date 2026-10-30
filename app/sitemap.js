export default function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://battlebyte.vercel.app";
  const now = new Date();

  return [
    { url: baseUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/sign-in`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/sign-up`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/dashboard`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/dashboard/arena`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/dashboard/leaderboard`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/dashboard/friends`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/dashboard/payments`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/dashboard/profile`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/dashboard/settings`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/dashboard/my-arena`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/dashboard/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/dashboard/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];
}
