import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import {
  fetchPrayerTimes,
  fetchPrayerTimesForDuration,
  PRAYERS,
  type PrayerDay,
  type PrayerKey,
  type PrayerResponse,
} from "../lib/prayer-times";
import {
  clearPrayerReminders,
  requestReminderPermissions,
  syncPrayerReminders,
} from "../lib/reminders";
import {
  DEFAULT_ZONE,
  FALLBACK_ZONES,
  fetchJakimZones,
  findNearestZoneFromCoordinates,
  findZoneByCode,
  inferZoneFromLocation,
  type GeographicCoordinate,
  type LocationClue,
  type PrayerZone,
} from "../lib/zones";

const SETTINGS_KEY = "sunnah-reminder/settings-v1";
const TIMETABLE_CACHE_KEY = "sunnah-reminder/timetable-v1";
const SUNNAH_CALENDAR_DAYS = 60;

export type ThemePreference = "system" | "light" | "dark";
export type LocationMode = "automatic" | "manual";

export type AppSettings = {
  zone: string;
  locationMode: LocationMode;
  theme: ThemePreference;
  remindersEnabled: boolean;
  enabledPrayers: PrayerKey[];
};

type TimetableCache = {
  zone: string;
  timetable: PrayerResponse;
  savedAt: number;
};

type LocationMatchResult = {
  zone?: PrayerZone;
  matchSource?: "locality" | "nearest";
  error?: string;
};

const DEFAULT_SETTINGS: AppSettings = {
  zone: DEFAULT_ZONE,
  locationMode: "manual",
  theme: "system",
  remindersEnabled: false,
  enabledPrayers: PRAYERS.map((prayer) => prayer.key),
};

export function usePrayerApp() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [zones, setZones] = useState<PrayerZone[]>(FALLBACK_ZONES);
  const [timetable, setTimetable] = useState<PrayerResponse | null>(null);
  const [sunnahDays, setSunnahDays] = useState<PrayerDay[]>([]);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSunnahLoading, setIsSunnahLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedZone =
    findZoneByCode(zones, settings.zone) ?? findZoneByCode(FALLBACK_ZONES, settings.zone);

  useEffect(() => {
    async function restoreAppState() {
      try {
        const [[, savedSettings], [, savedTimetable]] = await AsyncStorage.multiGet([
          SETTINGS_KEY,
          TIMETABLE_CACHE_KEY,
        ]);
        const restoredSettings = parseSettings(savedSettings) ?? DEFAULT_SETTINGS;
        const cachedTimetable = parseTimetableCache(savedTimetable);

        setSettings(restoredSettings);

        if (cachedTimetable?.zone === restoredSettings.zone) {
          setTimetable(cachedTimetable.timetable);
          setLastUpdated(cachedTimetable.savedAt);
        }
      } finally {
        setIsHydrated(true);
      }
    }

    void restoreAppState();
  }, []);

  useEffect(() => {
    let isActive = true;

    async function loadZones() {
      try {
        const latestZones = await fetchJakimZones();

        if (isActive) {
          setZones(latestZones);
        }
      } catch {
        // The local list keeps common zones selectable while the catalog is offline.
      }
    }

    void loadZones();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (isHydrated) {
      void AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
  }, [isHydrated, settings]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    let isActive = true;

    async function loadTimetable() {
      setIsLoading(true);
      setError(null);

      try {
        const latestTimetable = await fetchAndCacheTimetable(settings.zone);

        if (isActive) {
          setTimetable(latestTimetable);
          setLastUpdated(Date.now());
        }
      } catch (caughtError) {
        if (isActive) {
          setError(toMessage(caughtError, "Prayer times could not be refreshed."));
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadTimetable();

    return () => {
      isActive = false;
    };
  }, [isHydrated, settings.zone]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    let isActive = true;

    async function loadSunnahCalendar() {
      setIsSunnahLoading(true);
      setSunnahDays([]);

      try {
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + SUNNAH_CALENDAR_DAYS);
        const calendar = await fetchPrayerTimesForDuration(settings.zone, startDate, endDate);

        if (isActive) {
          setSunnahDays(calendar.prayerTime);
        }
      } catch {
        // The weekly timetable still supplies nearby observances when the extended calendar is unavailable.
      } finally {
        if (isActive) {
          setIsSunnahLoading(false);
        }
      }
    }

    void loadSunnahCalendar();

    return () => {
      isActive = false;
    };
  }, [isHydrated, settings.zone]);

  useEffect(() => {
    if (!isHydrated || settings.locationMode !== "automatic") {
      return;
    }

    void detectCurrentZone(false);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void detectCurrentZone(false);
      }
    });

    return () => subscription.remove();
  }, [isHydrated, settings.locationMode, zones]);

  useEffect(() => {
    if (!isHydrated || !settings.remindersEnabled || !timetable) {
      return;
    }

    void syncPrayerReminders(timetable.prayerTime, settings.enabledPrayers, settings.zone).catch(
      () => undefined,
    );
  }, [isHydrated, settings.enabledPrayers, settings.remindersEnabled, settings.zone, timetable]);

  function selectZone(code: string) {
    const normalizedCode = code.trim().toUpperCase();

    if (!/^[A-Z]{3}0[1-9]$/.test(normalizedCode)) {
      return false;
    }

    setIsLocating(false);
    setSettings((current) => ({ ...current, locationMode: "manual", zone: normalizedCode }));
    return true;
  }

  function setTheme(theme: ThemePreference) {
    setSettings((current) => ({ ...current, theme }));
  }

  async function setRemindersEnabled(
    enabled: boolean,
  ): Promise<"granted" | "denied" | "unavailable"> {
    if (!enabled) {
      await clearPrayerReminders();
      setSettings((current) => ({ ...current, remindersEnabled: false }));
      return "granted";
    }

    const permissionResult = await requestReminderPermissions();

    if (permissionResult !== "granted") {
      return permissionResult;
    }

    setSettings((current) => ({ ...current, remindersEnabled: true }));
    return "granted";
  }

  function setPrayerEnabled(prayer: PrayerKey, enabled: boolean) {
    setSettings((current) => {
      const enabledPrayers = enabled
        ? PRAYERS.filter(({ key }) => current.enabledPrayers.includes(key) || key === prayer).map(
            ({ key }) => key,
          )
        : current.enabledPrayers.filter((key) => key !== prayer);

      return { ...current, enabledPrayers };
    });
  }

  async function refresh() {
    setIsLoading(true);
    setError(null);

    try {
      const latestTimetable = await fetchAndCacheTimetable(settings.zone);
      setTimetable(latestTimetable);
      setLastUpdated(Date.now());
    } catch (caughtError) {
      setError(toMessage(caughtError, "Prayer times could not be refreshed."));
    } finally {
      setIsLoading(false);
    }
  }

  async function detectCurrentZone(requestPermission = true): Promise<LocationMatchResult> {
    setIsLocating(true);

    try {
      const permission = requestPermission
        ? await Location.requestForegroundPermissionsAsync()
        : await Location.getForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        return {
          error: requestPermission
            ? "Location permission was not granted."
            : "Enable location permission to keep this zone updated automatically.",
        };
      }

      const catalogPromise =
        zones.length >= FALLBACK_ZONES.length
          ? Promise.resolve(zones)
          : fetchJakimZones().catch(() => undefined);
      const position = await getDevicePosition();
      const places = await Location.reverseGeocodeAsync(position.coords);
      const latestZones = (await catalogPromise) ?? zones;
      const hasCompleteCatalog = latestZones.length >= FALLBACK_ZONES.length;

      if (latestZones !== zones) {
        setZones(latestZones);
      }

      const match = findZoneForCoordinates(
        places,
        position.coords,
        latestZones,
        hasCompleteCatalog,
      );

      const matchedZone = match.zone;

      if (!matchedZone) {
        return { error: "This location could not be matched to a JAKIM zone." };
      }

      setSettings((current) => ({
        ...current,
        locationMode: "automatic",
        zone: matchedZone.code,
      }));
      return { zone: matchedZone, matchSource: match.source };
    } catch (caughtError) {
      return { error: toMessage(caughtError, "Your location could not be found.") };
    } finally {
      setIsLocating(false);
    }
  }

  return {
    detectCurrentZone,
    error,
    isHydrated,
    isLoading,
    isLocating,
    isSunnahLoading,
    lastUpdated,
    refresh,
    selectedZone,
    selectZone,
    setPrayerEnabled,
    setRemindersEnabled,
    setTheme,
    settings,
    sunnahDays,
    timetable,
    zones,
  };
}

async function fetchAndCacheTimetable(zone: string): Promise<PrayerResponse> {
  const timetable = await fetchPrayerTimes(zone);
  const cache: TimetableCache = { zone, timetable, savedAt: Date.now() };
  void AsyncStorage.setItem(TIMETABLE_CACHE_KEY, JSON.stringify(cache));
  return timetable;
}

function parseSettings(value: string | null): AppSettings | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(value) as Partial<AppSettings>;

    if (
      typeof parsed.zone !== "string" ||
      (parsed.locationMode !== undefined &&
        !["automatic", "manual"].includes(parsed.locationMode)) ||
      !["system", "light", "dark"].includes(parsed.theme ?? "") ||
      typeof parsed.remindersEnabled !== "boolean" ||
      !Array.isArray(parsed.enabledPrayers) ||
      !parsed.enabledPrayers.every((prayer): prayer is PrayerKey =>
        PRAYERS.some(({ key }) => key === prayer),
      )
    ) {
      return undefined;
    }

    return { ...parsed, locationMode: parsed.locationMode ?? "manual" } as AppSettings;
  } catch {
    return undefined;
  }
}

function parseTimetableCache(value: string | null): TimetableCache | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(value) as Partial<TimetableCache>;

    if (
      typeof parsed.zone !== "string" ||
      typeof parsed.savedAt !== "number" ||
      !parsed.timetable ||
      !Array.isArray(parsed.timetable.prayerTime)
    ) {
      return undefined;
    }

    return parsed as TimetableCache;
  } catch {
    return undefined;
  }
}

function toMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function findZoneForCoordinates(
  places: LocationClue[],
  coordinates: GeographicCoordinate,
  zones: PrayerZone[],
  allowGeographicFallback: boolean,
): { zone?: PrayerZone; source?: "locality" | "nearest" } {
  const localityZone = places
    .map((place) => inferZoneFromLocation(place, zones, allowGeographicFallback))
    .find((zone): zone is PrayerZone => Boolean(zone));

  if (localityZone) {
    return { zone: localityZone, source: "locality" };
  }

  if (!allowGeographicFallback) {
    return {};
  }

  const nearestZone = findNearestZoneFromCoordinates(coordinates, zones, places);
  return nearestZone ? { zone: nearestZone, source: "nearest" } : {};
}

async function getDevicePosition() {
  try {
    return await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
  } catch (error) {
    const recentPosition = await Location.getLastKnownPositionAsync({
      maxAge: 10 * 60 * 1000,
      requiredAccuracy: 1000,
    });

    if (recentPosition) {
      return recentPosition;
    }

    throw error;
  }
}