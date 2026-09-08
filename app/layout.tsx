import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n";
import { LocaleProvider } from "@/lib/locale";
import AppHeader from "@/components/AppHeader";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) === "zh" ? "zh" : "en";
  return locale === "zh"
    ? {
        title: "音乐课程——乐理、练耳与写歌（零基础）",
        description: "互动式零基础音乐课程：练耳训练、和弦沙盒，每节课都有 AI 导师 Maestro。",
      }
    : {
        title: "Music Course — theory, ear training & songwriting for beginners",
        description:
          "An interactive beginner music course: ear-training drills, chord sandboxes, and an AI tutor in every lesson.",
      };
}

async function getLocale(): Promise<Locale> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return store.get(LOCALE_COOKIE)?.value === "zh" ? "zh" : "en";
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <LocaleProvider locale={locale}>
          <AppHeader />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
