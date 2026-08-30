export const JAKIM_TIMETABLE_URL =
  "https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat";

export const PRAYERS = [
  { key: "fajr", label: "Fajr", shortLabel: "Fajr" },
  { key: "dhuhr", label: "Dhuhr", shortLabel: "Dhuhr" },
  { key: "asr", label: "Asr", shortLabel: "Asr" },
  { key: "maghrib", label: "Maghrib", shortLabel: "Maghrib" },
  { key: "isha", label: "Isha", shortLabel: "Isha" },
] as const;

export type PrayerKey = (typeof PRAYERS)[number]["key"];

export type PrayerDay = {
  hijri: string;
  date: string;
  day: string;
  imsak: string;
  fajr: string;
  syuruk: string;
  dhuha?: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
};

export type PrayerResponse = {
  prayerTime: PrayerDay[];
  status: string;
  serverTime: string;
  periodType: string;
  lang: string;
  zone: string;
};

export type UpcomingPrayer = {
  prayer: (typeof PRAYERS)[number];
  date: Date;
};

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  januari: 0,
  feb: 1,
  february: 1,
  februari: 1,
  mar: 2,
  march: 2,
  mac: 2,
  apr: 3,
  april: 3,
  may: 4,
  mei: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  julai: 6,
  aug: 7,
  august: 7,
  ogos: 7,
  sep: 8,
  september: 8,
  sept: 8,
  oct: 9,
  october: 9,
  oktober: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
  disember: 11,
};

export async function fetchPrayerTimes(zone: string): Promise<PrayerResponse> {
  const url = `${JAKIM_TIMETABLE_URL}&zone=${encodeURIComponent(zone)}&period=week`;
  const response = await fetch(url);

  return readPrayerResponse(response);
}

export async function fetchPrayerTimesForDuration(
  zone: string,
  startDate: Date,
  endDate: Date,
): Promise<PrayerResponse> {
  const url = `${JAKIM_TIMETABLE_URL}&zone=${encodeURIComponent(zone)}&period=duration`;
  const response = await fetch(url, {
    body: `datestart=${formatApiDate(startDate)}&dateend=${formatApiDate(endDate)}`,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    method: "POST",
  });

  return readPrayerResponse(response);
}

async function readPrayerResponse(response: Response): Promise<PrayerResponse> {
  if (!response.ok) {
    throw new Error("Prayer times could not be reached right now.");
  }

  const data = (await response.json()) as PrayerResponse;

  if (data.status !== "OK!" || !Array.isArray(data.prayerTime) || data.prayerTime.length === 0) {
    throw new Error("JAKIM did not return a valid timetable for this zone.");
  }

  return data;
}

export function getPrayerDate(day: PrayerDay, time: string): Date | null {
  const [datePart, monthPart, yearPart] = day.date.split("-");
  const [hourPart, minutePart] = time.split(":");
  const dayOfMonth = Number(datePart);
  const month = MONTHS[monthPart?.toLowerCase() ?? ""];
  const year = Number(yearPart);
  const hours = Number(hourPart);
  const minutes = Number(minutePart);

  if (
    !Number.isInteger(dayOfMonth) ||
    month === undefined ||
    !Number.isInteger(year) ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes)
  ) {
    return null;
  }

  return new Date(year, month, dayOfMonth, hours, minutes, 0, 0);
}

export function findUpcomingPrayer(days: PrayerDay[], now = new Date()): UpcomingPrayer | null {
  for (const day of days) {
    for (const prayer of PRAYERS) {
      const date = getPrayerDate(day, day[prayer.key]);

      if (date && date.getTime() > now.getTime()) {
        return { prayer, date };
      }
    }
  }

  return null;
}

export function formatPrayerTime(time: string): string {
  const [hourPart, minutePart] = time.split(":");
  const hour = Number(hourPart);
  const minute = Number(minutePart);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return time;
  }

  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function formatCountdown(date: Date, now = new Date()): string {
  const milliseconds = Math.max(0, date.getTime() - now.getTime());
  const totalMinutes = Math.ceil(milliseconds / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0 && minutes === 0) {
    return "Now";
  }

  if (hours === 0) {
    return `${minutes} min`;
  }

  return `${hours}h ${minutes}m`;
}

export function formatDayDate(day: PrayerDay): string {
  const date = getPrayerDate(day, "12:00:00");

  if (!date) {
    return day.date;
  }

  return new Intl.DateTimeFormat("en-MY", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatApiDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}