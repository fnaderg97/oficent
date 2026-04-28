"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";

export default function LandingNav({ locale }: { locale: string }) {
  const t = useTranslations("nav");
  const otherLocale = locale === "en" ? "es" : "en";
  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur border-b border-slate-100">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
        <span className="font-bold text-slate-900 tracking-tight text-lg">Oficent</span>
        <div className="flex items-center gap-4">
          <Link
            href={`/${otherLocale}`}
            className="text-sm text-slate-500 hover:text-slate-900 transition-colors"
          >
            {otherLocale.toUpperCase()}
          </Link>
          <Link
            href={`/${locale}/tool`}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {t("tool")}
          </Link>
        </div>
      </div>
    </nav>
  );
}
