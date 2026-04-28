"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import Papa from "papaparse";
import { Upload } from "lucide-react";

interface Props {
  onAddresses: (addresses: string[]) => void;
}

export default function CsvUpload({ onAddresses }: Props) {
  const t = useTranslations("tool");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data;
        if (rows.length === 0) return;

        // Try column named "address" first; fall back to first column
        const firstKey = Object.keys(rows[0])[0];
        const key = Object.keys(rows[0]).find(
          (k) => k.toLowerCase().trim() === "address"
        ) ?? firstKey;

        const addresses = rows
          .map((r) => r[key]?.trim())
          .filter(Boolean) as string[];
        onAddresses(addresses);
      },
    });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  return (
    <div
      onDrop={onDrop}
      onDragOver={(e) => e.preventDefault()}
      onClick={() => inputRef.current?.click()}
      className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-6 flex flex-col items-center gap-2 cursor-pointer transition-colors bg-white"
    >
      <Upload className="w-6 h-6 text-slate-400" />
      <p className="text-sm font-medium text-slate-600">{t("dropzone")}</p>
      <p className="text-xs text-slate-400 text-center">{t("uploadHint")}</p>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={onInputChange}
        className="hidden"
      />
    </div>
  );
}
