import { getTranslations } from "next-intl/server";
import Link from "next/link";
import LandingNav from "@/components/LandingNav";
import HowItWorks from "@/components/HowItWorks";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "hero" });
  return { title: `Oficent — ${t("headline")}` };
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "hero" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });

  return (
    <div className="flex flex-col min-h-screen">
      <LandingNav locale={locale} />

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center pt-28 pb-20 px-6">
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-6">
          <span className="text-xs font-semibold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
            {t("eyebrow")}
          </span>
          <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 leading-tight tracking-tight">
            {t("headline")}
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl leading-relaxed">
            {t("subtext")}
          </p>
          <div className="flex flex-col items-center gap-2 mt-2">
            <Link
              href={`/${locale}/tool`}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-4 rounded-xl text-lg shadow-lg shadow-blue-200 transition-colors"
            >
              {t("cta")}
            </Link>
            <span className="text-xs text-slate-400">{t("badge")}</span>
          </div>
        </div>
      </main>

      <HowItWorks />

      <footer className="py-8 border-t border-slate-100 bg-white">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-2 text-sm text-slate-400">
          <span>
            {tFooter("copyright", { year: new Date().getFullYear() })}
          </span>
          <span className="font-medium text-slate-500">{tFooter("tagline")}</span>
        </div>
      </footer>
    </div>
  );
}
