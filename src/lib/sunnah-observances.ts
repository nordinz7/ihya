import {
  Body,
  Equator,
  Horizon,
  NextLocalSolarEclipse,
  NextLunarEclipse,
  Observer,
  SearchLocalSolarEclipse,
  SearchLunarEclipse,
} from "astronomy-engine";

import { getPrayerDate, type PrayerDay } from "./prayer-times";
import type { GeographicCoordinate } from "./zones";

const FASTING_HORIZON_DAYS = 60;
const MAX_SOLAR_ECLIPSE_SEARCHES = 12;
const MAX_LUNAR_ECLIPSE_SEARCHES = 24;

export type SunnahObservation = {
  id: string;
  kind: "fasting" | "prayer";
  title: string;
  detail: string;
  date: Date;
};

export function getUpcomingSunnahObservances(
  days: PrayerDay[],
  coordinates: GeographicCoordinate | undefined,
  now = new Date(),
): SunnahObservation[] {
  const today = startOfDay(now);
  const fastingEndDate = addDays(today, FASTING_HORIZON_DAYS);
  const observations = [
    ...getAyyamulBidhObservances(days, today, fastingEndDate),
    ...(coordinates ? getEclipsePrayerObservances(coordinates, now) : []),
  ];

  return observations.sort((first, second) => first.date.getTime() - second.date.getTime());
}

function getAyyamulBidhObservances(
  days: PrayerDay[],
  startDate: Date,
  endDate: Date,
): SunnahObservation[] {
  const observations: SunnahObservation[] = [];
  const includedMonths = new Set<string>();

  for (const day of days) {
    const date = getPrayerDate(day, "12:00:00");
    const [hijriYear, hijriMonth, hijriDayValue] = day.hijri.split("-");
    const hijriDay = Number(hijriDayValue);
    const monthKey = `${hijriYear}-${hijriMonth}`;

    if (
      !date ||
      date < startDate ||
      date > endDate ||
      hijriDay < 13 ||
      hijriDay > 15 ||
      includedMonths.has(monthKey)
    ) {
      continue;
    }

    includedMonths.add(monthKey);
    observations.push({
      id: `ayyamul-bidh-${monthKey}`,
      kind: "fasting",
      title: "Ayyamul Bidh fast",
      detail: "13th-15th Hijri fasting",
      date,
    });
  }

  return observations;
}

function getEclipsePrayerObservances(
  coordinates: GeographicCoordinate,
  now: Date,
): SunnahObservation[] {
  const observer = new Observer(coordinates.latitude, coordinates.longitude, 0);
  const solarEclipse = findNextVisibleSolarEclipse(observer, now);
  const lunarEclipse = findNextVisibleLunarEclipse(observer, now);

  return [solarEclipse, lunarEclipse].filter(
    (event): event is SunnahObservation => Boolean(event),
  );
}

function findNextVisibleSolarEclipse(
  observer: Observer,
  startDate: Date,
): SunnahObservation | undefined {
  let eclipse = SearchLocalSolarEclipse(startDate, observer);

  for (let attempt = 0; attempt < MAX_SOLAR_ECLIPSE_SEARCHES; attempt += 1) {
    const date = eclipse.peak.time.date;

    if (date > startDate && eclipse.peak.altitude > 0) {
      return {
        id: `solar-eclipse-${date.getTime()}`,
        kind: "prayer",
        title: "Solar eclipse prayer",
        detail: `${formatEclipseKind(eclipse.kind)} eclipse visible from your zone`,
        date,
      };
    }

    eclipse = NextLocalSolarEclipse(eclipse.peak.time, observer);
  }

  return undefined;
}

function findNextVisibleLunarEclipse(
  observer: Observer,
  startDate: Date,
): SunnahObservation | undefined {
  let eclipse = SearchLunarEclipse(startDate);

  for (let attempt = 0; attempt < MAX_LUNAR_ECLIPSE_SEARCHES; attempt += 1) {
    const date = eclipse.peak.date;
    const equatorial = Equator(Body.Moon, eclipse.peak, observer, true, true);
    const altitude = Horizon(eclipse.peak, observer, equatorial.ra, equatorial.dec, "normal").altitude;

    if (date > startDate && eclipse.kind !== "penumbral" && altitude > 0) {
      return {
        id: `lunar-eclipse-${date.getTime()}`,
        kind: "prayer",
        title: "Lunar eclipse prayer",
        detail: `${formatEclipseKind(eclipse.kind)} eclipse visible from your zone`,
        date,
      };
    }

    eclipse = NextLunarEclipse(eclipse.peak);
  }

  return undefined;
}

function formatEclipseKind(kind: string): string {
  return `${kind.slice(0, 1).toUpperCase()}${kind.slice(1)}`;
}

function addDays(date: Date, amount: number): Date {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return nextDate;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}