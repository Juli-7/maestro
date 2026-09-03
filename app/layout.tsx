import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Music Course — theory, ear training & songwriting for beginners",
  description:
    "An interactive beginner music course: ear-training drills, chord sandboxes, and an AI tutor in every lesson.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-background/80 backdrop-blur dark:border-zinc-800">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
            <Link href="/" className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Music Course
            </Link>
            <nav className="flex items-center gap-5 text-sm text-zinc-500">
              <Link href="/#theory" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
                Theory
              </Link>
              <Link href="/#songwriting" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
                Songwriting
              </Link>
              <Link
                href="/studio"
                className="font-medium text-rose-600 transition-colors hover:text-rose-500 dark:text-rose-400"
              >
                Song Studio
              </Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
