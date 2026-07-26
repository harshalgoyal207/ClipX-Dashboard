import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StoreInitializer } from "@/components/store-initializer";
import { MainLayout } from "@/components/layout/main-layout";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CLIPX Dashboard",
  description: "Modern SaaS-style internal dashboard for CLIPX short-form video editing agency.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-white text-zinc-900 flex h-[100dvh] w-full overflow-hidden overflow-x-hidden`}>
        <StoreInitializer>
          <MainLayout>
            {children}
          </MainLayout>
        </StoreInitializer>
      </body>
    </html>
  );
}
