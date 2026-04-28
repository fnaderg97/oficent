import { NextRequest, NextResponse } from "next/server";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");
  const mode = searchParams.get("mode") ?? "driving";
  const minutes = searchParams.get("minutes") ?? "30";

  if (!lat || !lng) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  const profile =
    mode === "transit"
      ? "driving" // Mapbox Isochrone doesn't support transit; fallback to driving
      : mode === "cycling"
      ? "cycling"
      : mode === "walking"
      ? "walking"
      : "driving";

  const url = new URL(
    `https://api.mapbox.com/isochrone/v1/mapbox/${profile}/${lng},${lat}`
  );
  url.searchParams.set("contours_minutes", minutes);
  url.searchParams.set("polygons", "true");
  url.searchParams.set("access_token", MAPBOX_TOKEN);

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) {
    return NextResponse.json({ error: "Isochrone failed" }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json(data);
}
