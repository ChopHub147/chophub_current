import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import GlobalCart from "@/components/global-cart";
import CustomerMobileNav from "@/components/customer-mobile-nav";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ChopHub",
  description: "Made With Love",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <footer className="border-t border-black/10 bg-[#073b23] px-5 py-8 text-sm text-white/80 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} ChopHub</p>
            <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/terms" className="hover:text-white hover:underline">Terms of Service</Link>
              <Link href="/privacy" className="hover:text-white hover:underline">Privacy Policy</Link>
              <Link href="/refunds" className="hover:text-white hover:underline">Refund Policy</Link>
            </nav>
          </div>
        </footer>
        <GlobalCart />
        <CustomerMobileNav />
      </body>
    </html>
  );
}
