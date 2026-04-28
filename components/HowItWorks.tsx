"use client";

import { useTranslations } from "next-intl";

export default function HowItWorks() {
  const t = useTranslations("how");
  const steps = t.raw("steps") as { number: string; title: string; body: string }[];
  return (
    <section className="py-24 bg-slate-50">
      <div className="max-w-5xl mx-auto px-6">
        <h2 className="text-3xl font-bold text-slate-900 text-center mb-16">
          {t("title")}
        </h2>
        <div className="grid md:grid-cols-3 gap-10">
          {steps.map((step) => (
            <div key={step.number} className="flex flex-col gap-3">
              <span className="text-5xl font-extrabold text-blue-100 leading-none">
                {step.number}
              </span>
              <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
