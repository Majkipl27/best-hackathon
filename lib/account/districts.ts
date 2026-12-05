/**
 * Gliwice districts with approximate centre points (lat, lng). Used to place a profile on the map
 * without an exact address: the stored point is the centre moved randomly by ~300–500 m.
 */
export const CITY_CENTER = { lat: 50.2945, lng: 18.6714 } as const;

export const GLIWICE_DISTRICTS: Record<string, { lat: number; lng: number }> = {
  Śródmieście: { lat: 50.2945, lng: 18.6665 },
  Zatorze: { lat: 50.304, lng: 18.672 },
  "Wójtowa Wieś": { lat: 50.287, lng: 18.648 },
  Sikornik: { lat: 50.279, lng: 18.638 },
  Politechnika: { lat: 50.289, lng: 18.678 },
  Trynek: { lat: 50.29, lng: 18.69 },
  Sośnica: { lat: 50.283, lng: 18.73 },
  Szobiszowice: { lat: 50.308, lng: 18.69 },
  Łabędy: { lat: 50.345, lng: 18.608 },
  Kopernika: { lat: 50.283, lng: 18.66 },
  "Stare Gliwice": { lat: 50.285, lng: 18.62 },
  Żerniki: { lat: 50.311, lng: 18.712 },
  Ostropa: { lat: 50.268, lng: 18.596 },
  Bojków: { lat: 50.255, lng: 18.63 },
  Czechowice: { lat: 50.317, lng: 18.625 },
  "Ligota Zabrska": { lat: 50.295, lng: 18.72 },
  "Obrońców Pokoju": { lat: 50.303, lng: 18.65 },
  Brzezinka: { lat: 50.268, lng: 18.68 },
  "Wilcze Gardło": { lat: 50.312, lng: 18.645 },
};

/** Centre of a district (case-insensitive), or the city centre when unknown. */
export function districtCenter(district: string) {
  const key = Object.keys(GLIWICE_DISTRICTS).find(
    (d) => d.toLocaleLowerCase("pl") === district.trim().toLocaleLowerCase("pl"),
  );
  return key ? GLIWICE_DISTRICTS[key] : CITY_CENTER;
}

/** Move a point by a random 300–500 m in a random direction (privacy, PROJECT.md §7). */
export function fuzzPoint(p: { lat: number; lng: number }, random: () => number = Math.random) {
  const meters = 300 + random() * 200;
  const angle = random() * 2 * Math.PI;
  const dLat = (meters * Math.cos(angle)) / 111_320;
  const dLng = (meters * Math.sin(angle)) / (111_320 * Math.cos((p.lat * Math.PI) / 180));
  return { lat: p.lat + dLat, lng: p.lng + dLng };
}

/** Great-circle distance in km. SQL version for queries: see lib/account/geo-sql.ts. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
