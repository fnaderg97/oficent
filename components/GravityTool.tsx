"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { X, MapPin, Loader2, Users } from "lucide-react";
import CsvUpload from "./CsvUpload";
import { computeCentroid, avgCommuteKm, type LatLng } from "@/lib/centroid";
import type { AnalysisResult } from "./MapView";

const MapView = dynamic(() => import("./MapView"), { ssr: false });

interface Employee {
  id: string;
  address: string;
  lat: number;
  lng: number;
  label: string;
}

type CommuteMode = "driving" | "transit" | "walking" | "cycling";

async function geocodeAddress(
  address: string
): Promise<{ lat: number; lng: number; label: string } | null> {
  const res = await fetch(`/api/geocode?address=${encodeURIComponent(address)}`);
  if (!res.ok) return null;
  return res.json();
}

async function fetchIsochrone(
  lat: number,
  lng: number,
  mode: CommuteMode
): Promise<GeoJSON.FeatureCollection | null> {
  const res = await fetch(`/api/isochrone?lat=${lat}&lng=${lng}&mode=${mode}&minutes=30`);
  if (!res.ok) return null;
  return res.json();
}

export default function GravityTool() {
  const t = useTranslations("tool");

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [manualInput, setManualInput] = useState("");
  const [geocoding, setGeocoding] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [center, setCenter] = useState<LatLng | null>(null);
  const [avgCommute, setAvgCommute] = useState<number | null>(null);
  const [officeInput, setOfficeInput] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [commuteMode, setCommuteMode] = useState<CommuteMode>("driving");
  const [error, setError] = useState<string | null>(null);

  const addEmployee = useCallback(
    async (address: string) => {
      if (!address.trim()) return;
      setGeocoding(true);
      setError(null);
      const result = await geocodeAddress(address);
      setGeocoding(false);
      if (!result) {
        setError(t("errorGeocode"));
        return;
      }
      setEmployees((prev) => [
        ...prev,
        { id: crypto.randomUUID(), address, lat: result.lat, lng: result.lng, label: result.label },
      ]);
    },
    [t]
  );

  const handleCsvAddresses = useCallback(async (addresses: string[]) => {
    setGeocoding(true);
    setError(null);
    const results = await Promise.all(addresses.map(geocodeAddress));
    setGeocoding(false);
    const newEmployees: Employee[] = [];
    results.forEach((r, i) => {
      if (r) {
        newEmployees.push({
          id: crypto.randomUUID(),
          address: addresses[i],
          lat: r.lat,
          lng: r.lng,
          label: r.label,
        });
      }
    });
    setEmployees((prev) => [...prev, ...newEmployees]);
  }, []);

  const handleAddManual = async () => {
    await addEmployee(manualInput);
    setManualInput("");
  };

  const handleCalculate = () => {
    if (employees.length < 2) return;
    setCalculating(true);
    const pts: LatLng[] = employees.map((e) => ({ lat: e.lat, lng: e.lng }));
    const c = computeCentroid(pts);
    const avg = avgCommuteKm(c, pts);
    setCenter(c);
    setAvgCommute(avg);
    setCalculating(false);
    setAnalysis(null);
  };

  const handleAnalyze = async () => {
    if (!officeInput.trim()) return;
    setAnalyzing(true);
    setError(null);
    const geo = await geocodeAddress(officeInput);
    if (!geo) {
      setError(t("errorGeocode"));
      setAnalyzing(false);
      return;
    }
    const iso = await fetchIsochrone(geo.lat, geo.lng, commuteMode);

    let teamCoveragePercent = 0;
    if (iso && employees.length > 0) {
      const coords = (iso.features[0]?.geometry as GeoJSON.Polygon)?.coordinates?.[0] ?? [];
      if (coords.length > 0) {
        const lngs = coords.map((c) => c[0]);
        const lats = coords.map((c) => c[1]);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const inside = employees.filter(
          (e) => e.lng >= minLng && e.lng <= maxLng && e.lat >= minLat && e.lat <= maxLat
        ).length;
        teamCoveragePercent = Math.round((inside / employees.length) * 100);
      }
    }

    setAnalysis({
      lat: geo.lat,
      lng: geo.lng,
      label: geo.label,
      isochroneGeoJSON: iso,
      avgCommute: avgCommuteKm(
        { lat: geo.lat, lng: geo.lng },
        employees.map((e) => ({ lat: e.lat, lng: e.lng }))
      ),
      teamCoveragePercent,
    });
    setAnalyzing(false);
  };

  const removeEmployee = (id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
    setCenter(null);
    setAnalysis(null);
    setAvgCommute(null);
  };

  const clearAll = () => {
    setEmployees([]);
    setCenter(null);
    setAnalysis(null);
    setAvgCommute(null);
    setManualInput("");
    setOfficeInput("");
    setError(null);
  };

  const modes: CommuteMode[] = ["driving", "transit", "walking", "cycling"];

  return (
    <div className="flex h-[calc(100vh-56px)]">
      {/* Sidebar */}
      <aside className="w-96 flex-shrink-0 bg-white border-r border-slate-100 flex flex-col overflow-y-auto">
        <div className="p-5 border-b border-slate-100">
          <h1 className="text-lg font-bold text-slate-900">{t("title")}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t("subtitle")}</p>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* CSV Upload */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 block">
              {t("uploadLabel")}
            </label>
            <CsvUpload onAddresses={handleCsvAddresses} />
          </div>

          {/* Manual input */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 block">
              {t("orManual")}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddManual()}
                placeholder={t("addressPlaceholder")}
                className="flex-1 text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleAddManual}
                disabled={!manualInput.trim() || geocoding}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-3 py-2 rounded-lg transition-colors"
              >
                {t("addAddress")}
              </button>
            </div>
          </div>

          {geocoding && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("geocoding")}
            </div>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}

          {/* Employee list */}
          {employees.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Users className="w-3 h-3 inline mr-1" />
                  {employees.length}{" "}
                  {employees.length === 1 ? t("employee") : t("employees")}
                </span>
                <button onClick={clearAll} className="text-xs text-red-400 hover:text-red-600">
                  {t("clearAll")}
                </button>
              </div>
              <ul className="space-y-1 max-h-44 overflow-y-auto pr-1">
                {employees.map((e) => (
                  <li
                    key={e.id}
                    className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2"
                  >
                    <MapPin className="w-3 h-3 text-blue-400 flex-shrink-0" />
                    <span className="flex-1 truncate">{e.address}</span>
                    <button
                      onClick={() => removeEmployee(e.id)}
                      className="text-slate-300 hover:text-red-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Commute mode */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 block">
              {t("mode.label")}
            </label>
            <div className="flex gap-1.5 flex-wrap">
              {modes.map((m) => (
                <button
                  key={m}
                  onClick={() => setCommuteMode(m)}
                  className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                    commuteMode === m
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t(`mode.${m}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Calculate button */}
          <button
            onClick={handleCalculate}
            disabled={employees.length < 2 || calculating}
            className="w-full bg-slate-900 hover:bg-slate-700 disabled:opacity-40 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {calculating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("calculating")}
              </>
            ) : (
              t("calculateBtn")
            )}
          </button>

          {/* Center result */}
          {center && avgCommute !== null && (
            <div className="bg-blue-50 rounded-xl p-4 flex flex-col gap-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {t("resultTitle")}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{t("resultSubtitle")}</p>
              <p className="text-sm font-mono text-slate-700 mt-2">
                {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
              </p>
              <p className="text-xs text-slate-500">
                {t("avgCommute")}: <strong>{avgCommute.toFixed(1)} {t("km")}</strong>
              </p>
            </div>
          )}

          {/* Analyze office */}
          {center && (
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {t("analyzeTitle")}
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={officeInput}
                  onChange={(e) => setOfficeInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                  placeholder={t("analyzePlaceholder")}
                  className="flex-1 text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
                <button
                  onClick={handleAnalyze}
                  disabled={!officeInput.trim() || analyzing}
                  className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium px-3 py-2 rounded-lg transition-colors"
                >
                  {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : t("analyzeBtn")}
                </button>
              </div>

              {analysis && (
                <div className="mt-3 bg-orange-50 rounded-xl p-4 flex flex-col gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
                    {t("isochroneLabel")}
                  </p>
                  <p className="text-xs text-slate-600 truncate">{analysis.label}</p>
                  {analysis.avgCommute !== undefined && (
                    <p className="text-xs text-slate-500">
                      {t("avgCommute")}: <strong>{analysis.avgCommute.toFixed(1)} {t("km")}</strong>
                    </p>
                  )}
                  {analysis.teamCoveragePercent !== undefined && (
                    <p className="text-xs text-slate-500">
                      <strong>{analysis.teamCoveragePercent}%</strong> {t("teamCoverage")}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Map */}
      <div className="flex-1 relative">
        {/* Legend */}
        <div className="absolute bottom-4 left-4 z-10 bg-white/90 backdrop-blur rounded-xl px-4 py-3 shadow text-xs flex flex-col gap-1.5">
          <LegendDot color="bg-blue-500" label={t("legend.employees")} />
          {center && <LegendDot color="bg-blue-700" label={t("legend.center")} />}
          {center && (
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full border-2 border-dashed border-blue-400 bg-blue-50 flex-shrink-0" />
              <span className="text-slate-600">1-mile radius</span>
            </div>
          )}
          {analysis && <LegendDot color="bg-orange-500" label={t("legend.office")} />}
          {analysis?.isochroneGeoJSON && (
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded border-2 border-orange-400 bg-orange-100 flex-shrink-0" />
              <span className="text-slate-600">{t("legend.isochrone")}</span>
            </div>
          )}
        </div>

        <MapView
          employees={employees}
          center={center}
          analysis={analysis}
          commuteMode={commuteMode}
        />
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`w-3 h-3 rounded-full flex-shrink-0 ${color}`} />
      <span className="text-slate-600">{label}</span>
    </div>
  );
}
