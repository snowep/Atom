import type { Metadata, Viewport } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import Providers from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jianghu | A Living Martial World",
  description:
    "Explore an original wuxia world, cultivate, gather, meet its people, and shape persistent stories.",
};

export const viewport: Viewport = {
  themeColor: "#111713",
  colorScheme: "dark",
};

const authEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && process.env.AUTH_SECRET && process.env.AUTH_DRIZZLE_URL);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider>
          <Providers authEnabled={authEnabled}>
            <a className="skip-link" href="#main-content">Skip to main content</a>
            {children}
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
