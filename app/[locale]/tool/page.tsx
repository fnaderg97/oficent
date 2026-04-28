import { getTranslations } from "next-intl/server";
import LandingNav from "@/components/LandingNav";
import GravityTool from "@/components/GravityTool";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tool" });
  return { title: `Oficent — ${t("title")}` };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const tFooter = await getTranslations({ locale, namespace: "footer" });

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <LandingNav locale={locale} />
      <main className="flex-1 pt-14">
        <GravityTool />
      </main>
      <footer className="py-6 border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-2 text-sm text-slate-400">
          <span>{tFooter("copyright", { year: new Date().getFullYear() })}</span>
          <span className="font-medium text-slate-500">{tFooter("tagline")}</span>
        </div>
      </footer>
    </div>
  );
}
