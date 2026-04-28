export interface LatLng {
  lat: number;
  lng: number;
}

/** Arithmetic mean centroid (sufficient for city-scale distances) */
export function computeCentroid(points: LatLng[]): LatLng {
  if (points.length === 0) throw new Error("No points");
  const sum = points.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
    { lat: 0, lng: 0 }
  );
  return { lat: sum.lat / points.length, lng: sum.lng / points.length };
}

/** Haversine distance in km */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinLng *
      sinLng;
  return R * 2 * Math.asin(Math.sqrt(h));
}

/** Average commute distance (km) from centroid to each employee */
export function avgCommuteKm(center: LatLng, employees: LatLng[]): number {
  if (employees.length === 0) return 0;
  const total = employees.reduce((sum, e) => sum + haversineKm(center, e), 0);
  return total / employees.length;
}


/** Generate a GeoJSON polygon approximating a circle */
export function circleGeoJSON(
  center: LatLng,
  radiusKm: number,
  steps = 64
): GeoJSON.Feature<GeoJSON.Polygon> {
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    const dLat = (radiusKm / 6371) * Math.cos(angle) * (180 / Math.PI);
    const dLng =
      ((radiusKm / 6371) * Math.sin(angle) * (180 / Math.PI)) /
      Math.cos((center.lat * Math.PI) / 180);
    coords.push([center.lng + dLng, center.lat + dLat]);
  }
  return {
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [coords] },
    properties: {},
  };
}
