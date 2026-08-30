export type PrayerZone = {
  code: string;
  state: string;
  areas: string[];
};

export type LocationClue = {
  city?: string | null;
  district?: string | null;
  region?: string | null;
  subregion?: string | null;
  name?: string | null;
};

export type GeographicCoordinate = {
  latitude: number;
  longitude: number;
};

const ZONE_CATALOG_URL =
  "https://raw.githubusercontent.com/acfatah/jakim-esolat-api/master/data/zone/groups.json";

export const DEFAULT_ZONE = "WLY01";

const ZONE_ANCHORS: Record<string, GeographicCoordinate> = {
  JHR01: { latitude: 2.44, longitude: 104.52 },
  JHR02: { latitude: 1.72, longitude: 103.91 },
  JHR03: { latitude: 2.03, longitude: 103.32 },
  JHR04: { latitude: 1.85, longitude: 102.93 },
  KDH01: { latitude: 6.12, longitude: 100.37 },
  KDH02: { latitude: 5.65, longitude: 100.49 },
  KDH03: { latitude: 6.26, longitude: 100.62 },
  KDH04: { latitude: 5.68, longitude: 100.92 },
  KDH05: { latitude: 5.36, longitude: 100.56 },
  KDH06: { latitude: 6.35, longitude: 99.8 },
  KDH07: { latitude: 5.8, longitude: 100.44 },
  KTN01: { latitude: 6.03, longitude: 102.23 },
  KTN03: { latitude: 4.88, longitude: 101.97 },
  MLK01: { latitude: 2.19, longitude: 102.25 },
  NGS01: { latitude: 2.7, longitude: 102.3 },
  NGS02: { latitude: 2.73, longitude: 101.94 },
  PHG01: { latitude: 2.8, longitude: 104.17 },
  PHG02: { latitude: 3.81, longitude: 103.33 },
  PHG03: { latitude: 3.45, longitude: 102.42 },
  PHG04: { latitude: 3.52, longitude: 101.91 },
  PHG05: { latitude: 3.31, longitude: 101.86 },
  PHG06: { latitude: 4.47, longitude: 101.38 },
  PLS01: { latitude: 6.44, longitude: 100.2 },
  PNG01: { latitude: 5.42, longitude: 100.33 },
  PRK01: { latitude: 4.2, longitude: 101.26 },
  PRK02: { latitude: 4.6, longitude: 101.08 },
  PRK03: { latitude: 5.42, longitude: 101.13 },
  PRK04: { latitude: 5.55, longitude: 101.38 },
  PRK05: { latitude: 4.02, longitude: 101.02 },
  PRK06: { latitude: 4.85, longitude: 100.74 },
  PRK07: { latitude: 4.86, longitude: 100.8 },
  SBH01: { latitude: 5.84, longitude: 118.12 },
  SBH02: { latitude: 6.44, longitude: 117.02 },
  SBH03: { latitude: 5.03, longitude: 118.33 },
  SBH04: { latitude: 4.24, longitude: 117.89 },
  SBH05: { latitude: 6.88, longitude: 116.84 },
  SBH06: { latitude: 6.07, longitude: 116.55 },
  SBH07: { latitude: 5.98, longitude: 116.07 },
  SBH08: { latitude: 5.34, longitude: 116.16 },
  SBH09: { latitude: 5.35, longitude: 115.75 },
  SGR01: { latitude: 3.12, longitude: 101.65 },
  SGR02: { latitude: 3.34, longitude: 101.25 },
  SGR03: { latitude: 3.04, longitude: 101.45 },
  SWK01: { latitude: 4.75, longitude: 115.0 },
  SWK02: { latitude: 4.4, longitude: 113.99 },
  SWK03: { latitude: 3.17, longitude: 113.04 },
  SWK04: { latitude: 2.29, longitude: 111.83 },
  SWK05: { latitude: 2.13, longitude: 111.52 },
  SWK06: { latitude: 1.24, longitude: 111.46 },
  SWK07: { latitude: 1.46, longitude: 110.49 },
  SWK08: { latitude: 1.55, longitude: 110.35 },
  SWK09: { latitude: 1.02, longitude: 110.6 },
  TRG01: { latitude: 5.33, longitude: 103.14 },
  TRG02: { latitude: 5.83, longitude: 102.55 },
  TRG03: { latitude: 5.07, longitude: 102.93 },
  TRG04: { latitude: 4.76, longitude: 103.42 },
  WLY01: { latitude: 3.14, longitude: 101.69 },
  WLY02: { latitude: 5.28, longitude: 115.23 },
};

const STATE_ALIASES: Record<string, string[]> = {
  Johor: ["johor"],
  Kedah: ["kedah"],
  Kelantan: ["kelantan"],
  Melaka: ["melaka", "malacca"],
  "Negeri Sembilan": ["negeri sembilan", "n sembilan"],
  Pahang: ["pahang"],
  Perlis: ["perlis"],
  "Pulau Pinang": ["pulau pinang", "penang"],
  Perak: ["perak"],
  Sabah: ["sabah"],
  Selangor: ["selangor"],
  Sarawak: ["sarawak"],
  Terengganu: ["terengganu"],
  "Wilayah Persekutuan": [
    "wilayah persekutuan",
    "federal territory",
    "kuala lumpur",
    "putrajaya",
    "labuan",
  ],
};

export const FALLBACK_ZONES: PrayerZone[] = [
  { code: "JHR01", state: "Johor", areas: ["Pulau Aur", "Pulau Pemanggil"] },
  { code: "JHR02", state: "Johor", areas: ["Johor Bahru", "Kota Tinggi", "Mersing"] },
  { code: "JHR03", state: "Johor", areas: ["Kluang", "Pontian"] },
  { code: "JHR04", state: "Johor", areas: ["Batu Pahat", "Muar", "Segamat", "Gemas Johor"] },
  { code: "KDH01", state: "Kedah", areas: ["Kota Setar", "Kubang Pasu", "Pokok Sena (Daerah Kecil)"] },
  { code: "KDH02", state: "Kedah", areas: ["Kuala Muda", "Yan", "Pendang"] },
  { code: "KDH03", state: "Kedah", areas: ["Padang Terap", "Sik"] },
  { code: "KDH04", state: "Kedah", areas: ["Baling"] },
  { code: "KDH05", state: "Kedah", areas: ["Bandar Baharu", "Kulim"] },
  { code: "KDH06", state: "Kedah", areas: ["Langkawi"] },
  { code: "KDH07", state: "Kedah", areas: ["Puncak Gunung Jerai"] },
  { code: "KTN01", state: "Kelantan", areas: ["Bachok", "Kota Bharu", "Machang", "Pasir Mas", "Pasir Puteh", "Tanah Merah", "Tumpat", "Kuala Krai", "Mukim Chiku"] },
  { code: "KTN03", state: "Kelantan", areas: ["Gua Musang (Daerah Galas Dan Bertam)", "Jeli"] },
  { code: "MLK01", state: "Melaka", areas: ["Melaka"] },
  { code: "NGS01", state: "Negeri Sembilan", areas: ["Tampin", "Jempol"] },
  { code: "NGS02", state: "Negeri Sembilan", areas: ["Jelebu", "Kuala Pilah", "Port Dickson", "Rembau", "Seremban"] },
  { code: "PHG01", state: "Pahang", areas: ["Pulau Tioman"] },
  { code: "PHG02", state: "Pahang", areas: ["Kuantan", "Pekan", "Rompin", "Muadzam Shah"] },
  { code: "PHG03", state: "Pahang", areas: ["Jerantut", "Temerloh", "Maran", "Bera", "Chenor", "Jengka"] },
  { code: "PHG04", state: "Pahang", areas: ["Bentong", "Lipis", "Raub"] },
  { code: "PHG05", state: "Pahang", areas: ["Genting Sempah", "Janda Baik", "Bukit Tinggi"] },
  { code: "PHG06", state: "Pahang", areas: ["Cameron Highlands", "Genting Higlands", "Bukit Fraser"] },
  { code: "PLS01", state: "Perlis", areas: ["Kangar", "Padang Besar", "Arau"] },
  { code: "PNG01", state: "Pulau Pinang", areas: ["Pulau Pinang"] },
  { code: "PRK01", state: "Perak", areas: ["Tapah", "Slim River", "Tanjung Malim"] },
  { code: "PRK02", state: "Perak", areas: ["Kuala Kangsar", "Sg. Siput (Daerah Kecil)", "Ipoh", "Batu Gajah", "Kampar"] },
  { code: "PRK03", state: "Perak", areas: ["Lenggong", "Pengkalan Hulu", "Grik"] },
  { code: "PRK04", state: "Perak", areas: ["Temengor", "Belum"] },
  { code: "PRK05", state: "Perak", areas: ["Kg Gajah", "Teluk Intan", "Bagan Datuk", "Seri Iskandar", "Beruas", "Parit", "Lumut", "Sitiawan", "Pulau Pangkor"] },
  { code: "PRK06", state: "Perak", areas: ["Selama", "Taiping", "Bagan Serai", "Parit Buntar"] },
  { code: "PRK07", state: "Perak", areas: ["Bukit Larut"] },
  { code: "SBH01", state: "Sabah", areas: ["Bahagian Sandakan (Timur)", "Bukit Garam", "Semawang", "Temanggong", "Tambisan", "Bandar Sandakan", "Sukau"] },
  { code: "SBH02", state: "Sabah", areas: ["Beluran", "Telupid", "Pinangah", "Terusan", "Kuamut", "Bahagian Sandakan (Barat)"] },
  { code: "SBH03", state: "Sabah", areas: ["Lahad Datu", "Silabukan", "Kunak", "Sahabat", "Semporna", "Tungku", "Bahagian Tawau (Timur)"] },
  { code: "SBH04", state: "Sabah", areas: ["Bandar Tawau", "Balong", "Merotai", "Kalabakan", "Bahagian Tawau (Barat)"] },
  { code: "SBH05", state: "Sabah", areas: ["Kudat", "Kota Marudu", "Pitas", "Pulau Banggi", "Bahagian Kudat"] },
  { code: "SBH06", state: "Sabah", areas: ["Gunung Kinabalu"] },
  { code: "SBH07", state: "Sabah", areas: ["Kota Kinabalu", "Ranau", "Kota Belud", "Tuaran", "Penampang", "Papar", "Putatan", "Bahagian Pantai Barat"] },
  { code: "SBH08", state: "Sabah", areas: ["Pensiangan", "Keningau", "Tambunan", "Nabawan", "Bahagian Pendalaman (Atas)"] },
  { code: "SBH09", state: "Sabah", areas: ["Beaufort", "Kuala Penyu", "Sipitang", "Tenom", "Long Pa Sia", "Membakut", "Weston", "Bahagian Pendalaman (Bawah)"] },
  { code: "SGR01", state: "Selangor", areas: ["Gombak", "Petaling", "Sepang", "Hulu Langat", "Hulu Selangor", "Shah Alam"] },
  { code: "SGR02", state: "Selangor", areas: ["Kuala Selangor", "Sabak Bernam"] },
  { code: "SGR03", state: "Selangor", areas: ["Klang", "Kuala Langat"] },
  { code: "SWK01", state: "Sarawak", areas: ["Limbang", "Lawas", "Sundar", "Trusan"] },
  { code: "SWK02", state: "Sarawak", areas: ["Miri", "Niah", "Bekenu", "Sibuti", "Marudi"] },
  { code: "SWK03", state: "Sarawak", areas: ["Pandan", "Belaga", "Suai", "Tatau", "Sebauh", "Bintulu"] },
  { code: "SWK04", state: "Sarawak", areas: ["Sibu", "Mukah", "Dalat", "Song", "Igan", "Oya", "Balingian", "Kanowit", "Kapit"] },
  { code: "SWK05", state: "Sarawak", areas: ["Sarikei", "Matu", "Julau", "Rajang", "Daro", "Bintangor", "Belawai"] },
  { code: "SWK06", state: "Sarawak", areas: ["Lubok Antu", "Sri Aman", "Roban", "Debak", "Kabong", "Lingga", "Engkelili", "Betong", "Spaoh", "Pusa", "Saratok"] },
  { code: "SWK07", state: "Sarawak", areas: ["Serian", "Simunjan", "Samarahan", "Sebuyau", "Meludam"] },
  { code: "SWK08", state: "Sarawak", areas: ["Kuching", "Bau", "Lundu", "Sematan"] },
  { code: "SWK09", state: "Sarawak", areas: ["Zon Khas (Kampung Patarikan)"] },
  { code: "TRG01", state: "Terengganu", areas: ["Kuala Terengganu", "Marang", "Kuala Nerus"] },
  { code: "TRG02", state: "Terengganu", areas: ["Besut", "Setiu"] },
  { code: "TRG03", state: "Terengganu", areas: ["Hulu Terengganu"] },
  { code: "TRG04", state: "Terengganu", areas: ["Dungun", "Kemaman"] },
  { code: "WLY01", state: "Wilayah Persekutuan", areas: ["Kuala Lumpur", "Putrajaya"] },
  { code: "WLY02", state: "Wilayah Persekutuan", areas: ["Labuan"] },
];

export async function fetchJakimZones(): Promise<PrayerZone[]> {
  const response = await fetch(ZONE_CATALOG_URL);

  if (!response.ok) {
    throw new Error("The JAKIM zone catalog is unavailable.");
  }

  const zones = (await response.json()) as PrayerZone[];

  if (!Array.isArray(zones) || zones.some((zone) => !isZone(zone))) {
    throw new Error("The JAKIM zone catalog is invalid.");
  }

  return zones.sort((first, second) => first.code.localeCompare(second.code));
}

export function findZoneByCode(zones: PrayerZone[], code: string): PrayerZone | undefined {
  return zones.find((zone) => zone.code === code.toUpperCase());
}

export function getZoneAnchor(code: string): GeographicCoordinate | undefined {
  return ZONE_ANCHORS[code.toUpperCase()];
}

export function searchPrayerZones(query: string, zones: PrayerZone[]): PrayerZone[] {
  const normalizedQuery = normalize(query);

  if (!normalizedQuery) {
    return zones;
  }

  const queryTerms = normalizedQuery.split(" ");

  return zones
    .map((zone) => ({ zone, score: getSearchScore(zone, normalizedQuery, queryTerms) }))
    .filter((result): result is { zone: PrayerZone; score: number } => result.score !== undefined)
    .sort((first, second) => first.score - second.score || first.zone.code.localeCompare(second.zone.code))
    .map(({ zone }) => zone);
}

export function formatZoneName(zone: PrayerZone | undefined, fallbackCode: string): string {
  if (!zone) {
    return fallbackCode;
  }

  return `${zone.areas.slice(0, 2).join(", ")} - ${zone.state}`;
}

export function inferZoneFromLocation(
  clue: LocationClue,
  zones: PrayerZone[],
  allowStateFallback = true,
): PrayerZone | undefined {
  const terms = getLocationTerms([clue]);
  let match: PrayerZone | undefined;
  let highestScore = 0;

  for (const zone of zones) {
    const areas = zone.areas.map(normalize);
    const state = normalize(zone.state);
    let score = 0;

    for (const term of terms) {
      if (areas.some((area) => area === term)) {
        score = Math.max(score, 4);
      } else if (areas.some((area) => isSimilarLocationName(area, term))) {
        score = Math.max(score, 3);
      } else if (state === term) {
        score = Math.max(score, 1);
      }
    }

    if (score > highestScore) {
      match = zone;
      highestScore = score;
    }
  }

  if (highestScore >= 3) {
    return match;
  }

  const stateZones = findZonesInDetectedState([clue], zones);
  return allowStateFallback && stateZones.length === 1 ? stateZones[0] : undefined;
}

export function findNearestZoneFromCoordinates(
  coordinates: GeographicCoordinate,
  zones: PrayerZone[],
  clues: LocationClue[] = [],
): PrayerZone | undefined {
  if (!Number.isFinite(coordinates.latitude) || !Number.isFinite(coordinates.longitude)) {
    return undefined;
  }

  const stateZones = findZonesInDetectedState(clues, zones);
  const candidates = stateZones.length > 0 ? stateZones : zones;
  let nearestZone: PrayerZone | undefined;
  let shortestDistance = Number.POSITIVE_INFINITY;

  for (const zone of candidates) {
    const anchor = ZONE_ANCHORS[zone.code];

    if (!anchor) {
      continue;
    }

    const distance = getDistanceInKilometers(coordinates, anchor);

    if (distance < shortestDistance) {
      nearestZone = zone;
      shortestDistance = distance;
    }
  }

  return nearestZone;
}

function isZone(value: unknown): value is PrayerZone {
  if (!value || typeof value !== "object") {
    return false;
  }

  const zone = value as PrayerZone;
  return (
    typeof zone.code === "string" &&
    typeof zone.state === "string" &&
    Array.isArray(zone.areas) &&
    zone.areas.every((area) => typeof area === "string")
  );
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getLocationTerms(clues: LocationClue[]): string[] {
  return Array.from(
    new Set(
      clues
        .flatMap((clue) => [clue.city, clue.district, clue.subregion, clue.region, clue.name])
        .filter((value): value is string => Boolean(value))
        .map(normalize)
        .filter(Boolean),
    ),
  );
}

function findZonesInDetectedState(clues: LocationClue[], zones: PrayerZone[]): PrayerZone[] {
  const terms = getLocationTerms(clues);

  return zones.filter((zone) => {
    const aliases = [zone.state, ...(STATE_ALIASES[zone.state] ?? [])].map(normalize);
    return terms.some((term) => aliases.some((alias) => isSimilarLocationName(alias, term)));
  });
}

function isSimilarLocationName(first: string, second: string): boolean {
  return (
    first === second ||
    (first.length >= 4 && second.length >= 4 && (first.includes(second) || second.includes(first)))
  );
}

function getSearchScore(
  zone: PrayerZone,
  query: string,
  queryTerms: string[],
): number | undefined {
  const code = normalize(zone.code);
  const state = normalize(zone.state);
  const areas = zone.areas.map(normalize);
  const candidates = [code, state, ...areas];

  if (!queryTerms.every((term) => candidates.some((candidate) => candidate.includes(term)))) {
    return undefined;
  }

  if (code === query || areas.includes(query)) {
    return 0;
  }

  if (code.startsWith(query) || areas.some((area) => area.startsWith(query))) {
    return 1;
  }

  if (state === query) {
    return 2;
  }

  return 3;
}

function getDistanceInKilometers(first: GeographicCoordinate, second: GeographicCoordinate): number {
  const earthRadiusInKilometers = 6371;
  const latitudeDifference = toRadians(second.latitude - first.latitude);
  const longitudeDifference = toRadians(second.longitude - first.longitude);
  const distance =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(first.latitude)) *
      Math.cos(toRadians(second.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return earthRadiusInKilometers * 2 * Math.atan2(Math.sqrt(distance), Math.sqrt(1 - distance));
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}