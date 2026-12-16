// Helper geografi untuk pencarian sesi terdekat.

export const EARTH_RADIUS_KM = 6371;
/** Radius pencarian sesi terdekat (km). Ubah di sini saja. */
export const NEARBY_RADIUS_KM = 50;
/** Jumlah maksimal sesi terdekat yang dikirim. */
export const NEARBY_LIMIT = 50;
const KM_PER_DEGREE_LAT = 111;

const toRad = (deg) => (deg * Math.PI) / 180;

/** Jarak dua titik (km) dengan rumus Haversine. */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** true kalau v number valid dalam rentang [min, max]. */
export function isCoordinate(v, min, max) {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

/**
 * Filter Prisma bounding box di sekitar titik (pre-filter kasar,
 * jarak pasti tetap dicek dengan haversineKm).
 * Menangani kutub (tanpa filter longitude) dan garis tanggal 180°.
 */
export function boundingBoxWhere(lat, lng, radiusKm) {
  const latDelta = radiusKm / KM_PER_DEGREE_LAT;
  const minLat = Math.max(-90, lat - latDelta);
  const maxLat = Math.min(90, lat + latDelta);
  const where = { latitude: { gte: minLat, lte: maxLat } };

  const cosLat = Math.cos(toRad(lat));
  // Dekat kutub kotaknya mencakup semua longitude.
  if (maxLat >= 90 || minLat <= -90 || cosLat < 1e-6) return where;
  const lngDelta = radiusKm / (KM_PER_DEGREE_LAT * cosLat);
  if (lngDelta >= 180) return where;

  const minLng = lng - lngDelta;
  const maxLng = lng + lngDelta;
  if (minLng < -180) {
    return { ...where, OR: [{ longitude: { gte: minLng + 360 } }, { longitude: { lte: maxLng } }] };
  }
  if (maxLng > 180) {
    return { ...where, OR: [{ longitude: { gte: minLng } }, { longitude: { lte: maxLng - 360 } }] };
  }
  return { ...where, longitude: { gte: minLng, lte: maxLng } };
}
