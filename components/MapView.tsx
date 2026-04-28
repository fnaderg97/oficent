"use client";

import { useEffect, useRef, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { LatLng } from "@/lib/centroid";
import { circleGeoJSON } from "@/lib/centroid";

export interface AnalysisResult {
  lat: number;
  lng: number;
  label: string;
  isochroneGeoJSON?: GeoJSON.FeatureCollection | null;
  avgCommute?: number;
  teamCoveragePercent?: number;
}

interface MapViewProps {
  employees: (LatLng & { label: string })[];
  center: LatLng | null;
  analysis: AnalysisResult | null;
  commuteMode: string;
}

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;
const ONE_MILE_KM = 1.60934;

export default function MapView({ employees, center, analysis }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const styleReadyRef = useRef(false);

  // Keep latest props in refs so the "load" callback always has fresh data
  const employeesRef = useRef(employees);
  const centerRef = useRef(center);
  const analysisRef = useRef(analysis);
  employeesRef.current = employees;
  centerRef.current = center;
  analysisRef.current = analysis;

  // ─── Core render function (always reads from refs) ──────────────────────
  const applyRender = useCallback(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) return;

    const emps = employeesRef.current;
    const ctr = centerRef.current;
    const ana = analysisRef.current;

    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Employee markers
    emps.forEach((emp) => {
      const el = document.createElement("div");
      el.style.cssText =
        "width:12px;height:12px;border-radius:50%;background:#3b82f6;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,.2)";
      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([emp.lng, emp.lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 12 }).setHTML(
            `<p style="font-size:12px;font-weight:500;color:#334155">${emp.label}</p>`
          )
        )
        .addTo(map);
      markersRef.current.push(marker);
    });

    // Center of gravity pin
    if (ctr) {
      const el = document.createElement("div");
      el.style.cssText =
        "width:22px;height:22px;border-radius:50%;background:#1d4ed8;border:3px solid white;" +
        "box-shadow:0 0 0 3px rgba(59,130,246,.4),0 2px 8px rgba(0,0,0,.2)";
      const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([ctr.lng, ctr.lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 14 }).setHTML(
            `<p style="font-size:12px;font-weight:700;color:#1d4ed8">Center of gravity</p>`
          )
        )
        .addTo(map);
      markersRef.current.push(marker);
    }

    // Candidate office pin
    if (ana) {
      const el = document.createElement("div");
      el.style.cssText =
        "width:20px;height:20px;border-radius:50%;background:#f97316;border:2px solid white;" +
        "box-shadow:0 2px 6px rgba(0,0,0,.2)";
      const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([ana.lng, ana.lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 14 }).setHTML(
            `<p style="font-size:12px;font-weight:700;color:#ea580c">Candidate office</p>
             <p style="font-size:11px;color:#64748b;margin-top:2px">${ana.label}</p>`
          )
        )
        .addTo(map);
      markersRef.current.push(marker);
    }

    // Remove old layers/sources
    ["isochrone-fill", "isochrone-outline", "center-circle-fill", "center-circle-outline"].forEach(
      (id) => { if (map.getLayer(id)) map.removeLayer(id); }
    );
    ["isochrone", "center-circle"].forEach(
      (id) => { if (map.getSource(id)) map.removeSource(id); }
    );

    // 1-mile circle around center
    if (ctr) {
      map.addSource("center-circle", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [circleGeoJSON(ctr, ONE_MILE_KM)] },
      });
      map.addLayer({ id: "center-circle-fill", type: "fill", source: "center-circle",
        paint: { "fill-color": "#3b82f6", "fill-opacity": 0.08 } });
      map.addLayer({ id: "center-circle-outline", type: "line", source: "center-circle",
        paint: { "line-color": "#3b82f6", "line-width": 1.5, "line-dasharray": [3, 2] } });
    }

    // Isochrone polygon
    if (ana?.isochroneGeoJSON) {
      map.addSource("isochrone", { type: "geojson", data: ana.isochroneGeoJSON });
      map.addLayer({ id: "isochrone-fill", type: "fill", source: "isochrone",
        paint: { "fill-color": "#f97316", "fill-opacity": 0.12 } });
      map.addLayer({ id: "isochrone-outline", type: "line", source: "isochrone",
        paint: { "line-color": "#f97316", "line-width": 2 } });
    }

    // ─── Camera ────────────────────────────────────────────────────────────
    if (ctr) {
      map.flyTo({ center: [ctr.lng, ctr.lat], zoom: 12, duration: 900, essential: true });
    } else if (emps.length > 0) {
      const pts = emps.map((e) => [e.lng, e.lat] as [number, number]);
      if (pts.length === 0) return;
      if (pts.length === 1) {
        map.flyTo({ center: pts[0], zoom: 13, duration: 700 });
      } else {
        const bounds = pts.reduce(
          (b, p) => b.extend(p),
          new mapboxgl.LngLatBounds(pts[0], pts[0])
        );
        map.fitBounds(bounds, { padding: 80, maxZoom: 13, duration: 700 });
      }
    }
  }, []); // stable — reads from refs

  // ─── Init map once ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [-74.006, 40.7128],
      zoom: 11,
      projection: "mercator" as unknown as mapboxgl.Projection, // disable globe mode
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");
    mapRef.current = map;

    map.once("load", () => {
      styleReadyRef.current = true;
      applyRender(); // run with whatever data is in refs at this moment
    });

    return () => {
      map.remove();
      mapRef.current = null;
      styleReadyRef.current = false;
    };
  }, [applyRender]);

  // ─── Re-render when data changes ────────────────────────────────────────
  useEffect(() => {
    applyRender();
  }, [employees, center, analysis, applyRender]);

  return <div ref={containerRef} className="w-full h-full" />;
}
