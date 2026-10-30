import { Geist } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import Script from "next/script";
import { Suspense } from "react";
import { LoadingProvider } from "@/context/LoadingContext";
import GlobalTopLoadingBar from "@/components/shared/GlobalTopLoadingBar";
import NavigationEvents from "@/components/shared/NavigationEvents";
import localFont from 'next/font/local';

import GlobalErrorBoundary from "@/components/shared/GlobalErrorBoundary";

const myfont = localFont({ src: "./fonts/font.ttf" });

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://battlebyte.vercel.app"),
  title: {
    default: "BattleByte – Gamified Battle Arena for Learning",
    template: "%s | BattleByte",
  },
  description:
    "BattleByte is the ultimate gamified learning platform. Sharpen your skills through Solo Battles, challenge rivals in Live Multiplayer Arenas, and climb the global leaderboard.",
  keywords: [
    "learning platform", "coding battles", "quiz arena", "competitive learning",
    "gamified education", "multiplayer quiz", "leaderboard", "AI battles", "BattleByte",
  ],
  authors: [{ name: "BattleByte Team" }],
  creator: "BattleByte",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
  openGraph: {
    title: "BattleByte – Gamified Battle Arena",
    description: "Compete. Learn. Conquer. The gamified platform that makes learning addictive.",
    type: "website",
    siteName: "BattleByte",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "BattleByte Arena" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BattleByte – Gamified Battle Arena",
    description: "Compete. Learn. Conquer.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${myfont.className} h-full antialiased dark`}>
        <body className={`${myfont.className} min-h-full flex flex-col bg-black text-white selection:bg-[#17a6e2]/30 selection:text-white`}>
          <GlobalErrorBoundary>
            <LoadingProvider>
              <GlobalTopLoadingBar />
              <Suspense fallback={null}>
                <NavigationEvents />
              </Suspense>
              {children}
              <Toaster
                position="bottom-right"
                richColors
                toastOptions={{
                  style: {
                    background: "rgba(8, 72, 94, 0.85)",
                    border: "1px solid rgba(0, 162, 166, 0.35)",
                    color: "#ffffff",
                    backdropFilter: "blur(20px)",
                    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(23, 166, 226, 0.2)",
                  },
                }}
              />
              {/* Razorpay Checkout SDK */}
              <Script
                src="https://checkout.razorpay.com/v1/checkout.js"
                strategy="lazyOnload"
              />
            </LoadingProvider>
          </GlobalErrorBoundary>
        </body>
      </html>
    </ClerkProvider>
  );
}
