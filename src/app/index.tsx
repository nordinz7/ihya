import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  findUpcomingPrayer,
  formatCountdown,
  formatDayDate,
  formatPrayerTime,
  getPrayerDate,
  PRAYERS,
  type PrayerDay,
  type PrayerKey,
} from "../lib/prayer-times";
import {
  getUpcomingSunnahObservances,
  type SunnahObservation,
} from "../lib/sunnah-observances";
import {
  formatZoneName,
  getZoneAnchor,
  searchPrayerZones,
  type PrayerZone,
} from "../lib/zones";
import { type ThemePreference, usePrayerApp } from "../hooks/use-prayer-app";

type Palette = {
  background: string;
  surface: string;
  surfaceSubtle: string;
  text: string;
  muted: string;
  border: string;
  brand: string;
  brandDeep: string;
  brandSoft: string;
  accent: string;
  accentSoft: string;
  error: string;
  errorSoft: string;
  overlay: string;
  pattern: string;
  heroText: string;
  heroMuted: string;
  switchThumb: string;
};

const LIGHT: Palette = {
  background: "#F2F7F3",
  surface: "#FCFDFC",
  surfaceSubtle: "#E7F0EA",
  text: "#13251A",
  muted: "#637268",
  border: "#D4E1D8",
  brand: "#087354",
  brandDeep: "#07513D",
  brandSoft: "#D8F1E3",
  accent: "#C98225",
  accentSoft: "#FCEBD2",
  error: "#B54432",
  errorSoft: "#FBE8E5",
  overlay: "rgba(10, 25, 16, 0.42)",
  pattern: "#D7E8DC",
  heroText: "#F7FFFA",
  heroMuted: "#D1F1DF",
  switchThumb: "#FFFFFF",
};

const DARK: Palette = {
  background: "#0D1812",
  surface: "#16251C",
  surfaceSubtle: "#1E3327",
  text: "#F1F6F2",
  muted: "#B3C3B8",
  border: "#314838",
  brand: "#65D3A1",
  brandDeep: "#0A4D39",
  brandSoft: "#153D2C",
  accent: "#F0B658",
  accentSoft: "#48361B",
  error: "#F28C7A",
  errorSoft: "#40221F",
  overlay: "rgba(0, 0, 0, 0.62)",
  pattern: "#1A3023",
  heroText: "#F4FFF8",
  heroMuted: "#CBEEDB",
  switchThumb: "#F7FFFA",
};

const PRAYER_ICONS = {
  fajr: "sunny-outline",
  dhuhr: "sunny",
  asr: "partly-sunny-outline",
  maghrib: "cloudy-night-outline",
  isha: "moon-outline",
} as const;

const ESOLAT_SOURCE_URL = "https://www.e-solat.gov.my/";

export default function PrayerDashboard() {
  const systemColorScheme = useColorScheme();
  const {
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
  } = usePrayerApp();
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [isZoneSheetOpen, setIsZoneSheetOpen] = useState(false);
  const [isSettingsSheetOpen, setIsSettingsSheetOpen] = useState(false);
  const [zoneQuery, setZoneQuery] = useState("");
  const [manualZone, setManualZone] = useState("");
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const isDark =
    settings.theme === "dark" || (settings.theme === "system" && systemColorScheme === "dark");
  const palette = isDark ? DARK : LIGHT;
  const styles = createStyles(palette);
  const days = timetable?.prayerTime ?? [];
  const selectedDay =
    days.length > 0 ? days[Math.min(selectedDayIndex, days.length - 1)] : undefined;
  const upcomingPrayer = findUpcomingPrayer(days, now);
  const observanceDays = sunnahDays.length > 0 ? sunnahDays : days;
  const sunnahObservances = getUpcomingSunnahObservances(
    observanceDays,
    getZoneAnchor(settings.zone),
    now,
  );
  const zoneName = formatZoneName(selectedZone, settings.zone);
  const visibleZones = searchPrayerZones(zoneQuery, zones);
  const canShowPreviousDay = selectedDayIndex > 0;
  const canShowNextDay = selectedDayIndex < days.length - 1;

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setSelectedDayIndex(0);
  }, [timetable?.zone]);

  async function handleReminderChange(enabled: boolean) {
    const result = await setRemindersEnabled(enabled);

    if (enabled && result !== "granted") {
      Alert.alert(
        result === "unavailable" ? "Reminders need a development build" : "Reminders need permission",
        result === "unavailable"
          ? Platform.OS === "web"
            ? "Prayer reminders are available in the Android and iOS app."
            : "Expo Go cannot schedule Android prayer reminders. Open this project in a development build to enable them."
          : "Allow notifications in your device settings to receive prayer reminders.",
      );
    }
  }

  async function handleCurrentLocation() {
    setLocationMessage(null);
    const result = await detectCurrentZone();

    if (result.zone) {
      const prefix = result.matchSource === "nearest" ? "Nearest JAKIM zone" : "Matched";
      setLocationMessage(`${prefix}: ${formatZoneName(result.zone, result.zone.code)}.`);
      setManualZone("");
      setZoneQuery("");
      return;
    }

    setLocationMessage(result.error ?? "Your location could not be matched to a JAKIM zone.");
  }

  function handleZoneSelection(zone: PrayerZone) {
    selectZone(zone.code);
    setIsZoneSheetOpen(false);
    setLocationMessage(null);
    setManualZone("");
    setZoneQuery("");
  }

  function handleManualZone() {
    if (selectZone(manualZone)) {
      setIsZoneSheetOpen(false);
      setLocationMessage(null);
      setManualZone("");
      setZoneQuery("");
      return;
    }

    Alert.alert("Invalid JAKIM zone", "Enter a zone code such as WLY01 or SGR01.");
  }

  function selectAdjacentDay(direction: -1 | 1) {
    setSelectedDayIndex((currentIndex) =>
      Math.max(0, Math.min(days.length - 1, currentIndex + direction)),
    );
  }

  if (!isHydrated) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.loadingScreen]} edges={["top", "bottom"]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.startupMark}>
          <Ionicons color={palette.brand} name="moon-outline" size={30} />
        </View>
        <ActivityIndicator color={palette.brand} size="small" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View pointerEvents="none" style={styles.backgroundRule} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl onRefresh={refresh} refreshing={isLoading} tintColor={palette.brand} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentColumn}>
          <View style={styles.topBar}>
            <View style={styles.topBarCopy}>
              <Text style={styles.brandLabel}>SUNNAH REMINDER</Text>
              <Text style={styles.todayLabel}>{formatToday(now)}</Text>
            </View>
            <View style={styles.topActions}>
              <Pressable
                accessibilityLabel="Refresh prayer times"
                accessibilityRole="button"
                hitSlop={8}
                onPress={refresh}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              >
                {isLoading ? (
                  <ActivityIndicator color={palette.brand} size="small" />
                ) : (
                  <Ionicons color={palette.text} name="refresh-outline" size={21} />
                )}
              </Pressable>
              <Pressable
                accessibilityLabel="Open appearance settings"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setIsSettingsSheetOpen(true)}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              >
                <Ionicons color={palette.text} name="settings-outline" size={21} />
              </Pressable>
            </View>
          </View>

          <Pressable
            accessibilityHint="Select a JAKIM prayer zone"
            accessibilityRole="button"
            onPress={() => setIsZoneSheetOpen(true)}
            style={({ pressed }) => [styles.locationChooser, pressed && styles.pressed]}
          >
            <View style={styles.locationIconWrap}>
              <Ionicons color={palette.brand} name="location-outline" size={20} />
            </View>
            <View style={styles.locationCopy}>
              <Text numberOfLines={1} style={styles.locationName}>
                {zoneName}
              </Text>
              <Text style={styles.locationCode}>
                {settings.locationMode === "automatic" ? "Auto location" : "Manual location"} · {settings.zone}
              </Text>
            </View>
            <Ionicons color={palette.muted} name="chevron-forward" size={19} />
          </Pressable>

          {upcomingPrayer ? (
            <LinearGradient
              colors={isDark ? ["#0B4432", "#0E6A4D", "#1D5864"] : ["#07513D", "#087354", "#146879"]}
              end={{ x: 1, y: 1 }}
              start={{ x: 0, y: 0 }}
              style={styles.hero}
            >
              <View style={styles.heroMainLine}>
                <View>
                  <View style={styles.heroLabelWrap}>
                    <Ionicons color={palette.heroMuted} name="time-outline" size={14} />
                    <Text style={styles.heroEyebrow}>NEXT PRAYER</Text>
                  </View>
                  <Text style={styles.heroPrayer}>{upcomingPrayer.prayer.label}</Text>
                </View>
                <View style={styles.heroTimeBlock}>
                  <Text style={styles.heroTime}>{formatClock(upcomingPrayer.date)}</Text>
                  <Text style={styles.heroCountdown}>{formatCountdown(upcomingPrayer.date, now)}</Text>
                </View>
              </View>
              <View style={styles.heroFooter}>
                <View style={styles.heroDivider} />
                <Text style={styles.heroFooterText}>
                  {formatFullDay(upcomingPrayer.date)}
                </Text>
              </View>
            </LinearGradient>
          ) : (
            <View style={styles.heroFallback}>
              {isLoading ? (
                <ActivityIndicator color={palette.brand} size="small" />
              ) : (
                <Ionicons color={palette.brand} name="cloud-offline-outline" size={24} />
              )}
              <Text style={styles.heroFallbackText}>
                {isLoading ? "Loading the current timetable" : "Prayer times are unavailable"}
              </Text>
            </View>
          )}

          {error ? (
            <Pressable
              accessibilityLabel="Retry loading prayer times"
              accessibilityRole="button"
              onPress={refresh}
              style={({ pressed }) => [styles.errorBanner, pressed && styles.pressed]}
            >
              <Ionicons color={palette.error} name="alert-circle-outline" size={20} />
              <Text numberOfLines={2} style={styles.errorText}>
                {error}
              </Text>
              <Ionicons color={palette.error} name="refresh-outline" size={18} />
            </Pressable>
          ) : null}

          <View style={styles.dayNavigator}>
            <Pressable
              accessibilityLabel="Show previous day"
              accessibilityRole="button"
              disabled={!canShowPreviousDay}
              onPress={() => selectAdjacentDay(-1)}
              style={({ pressed }) => [
                styles.dayNavigationButton,
                !canShowPreviousDay && styles.disabledDayNavigationButton,
                pressed && canShowPreviousDay && styles.pressed,
              ]}
            >
              <Ionicons color={canShowPreviousDay ? palette.text : palette.border} name="chevron-back" size={19} />
            </Pressable>
            <View style={styles.dayNavigatorCopy}>
              <Text style={styles.dayNavigatorTitle}>
                {selectedDay ? `${selectedDay.day}, ${formatDayDate(selectedDay)}` : "Prayer times"}
              </Text>
              <Text style={styles.dayNavigatorSubtitle}>
                {selectedDay ? selectedDay.hijri : "Current JAKIM timetable"}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Show next day"
              accessibilityRole="button"
              disabled={!canShowNextDay}
              onPress={() => selectAdjacentDay(1)}
              style={({ pressed }) => [
                styles.dayNavigationButton,
                !canShowNextDay && styles.disabledDayNavigationButton,
                pressed && canShowNextDay && styles.pressed,
              ]}
            >
              <Ionicons color={canShowNextDay ? palette.text : palette.border} name="chevron-forward" size={19} />
            </Pressable>
          </View>

          <View style={styles.scheduleSurface}>
            <View style={styles.compactScheduleHeader}>
              <View style={styles.compactScheduleCopy}>
                <Text style={styles.sectionTitle}>Prayer times</Text>
                <Text style={styles.sectionSubtitle}>{formatUpdateTime(lastUpdated, now)}</Text>
              </View>
              <View style={styles.reminderToggle}>
                <Ionicons
                  color={settings.remindersEnabled ? palette.brand : palette.muted}
                  name={settings.remindersEnabled ? "notifications" : "notifications-outline"}
                  size={18}
                />
                <Switch
                  accessibilityLabel="Enable prayer reminders"
                  onValueChange={handleReminderChange}
                  thumbColor={palette.switchThumb}
                  trackColor={{ false: palette.border, true: palette.brand }}
                  value={settings.remindersEnabled}
                />
              </View>
            </View>

            {selectedDay ? (
              <View style={styles.prayerGrid}>
                {PRAYERS.map((prayer) => (
                  <PrayerTile
                    day={selectedDay}
                    enabled={settings.enabledPrayers.includes(prayer.key)}
                    key={prayer.key}
                    onReminderChange={(enabled) => setPrayerEnabled(prayer.key, enabled)}
                    palette={palette}
                    prayer={prayer.key}
                    remindersEnabled={settings.remindersEnabled}
                    styles={styles}
                    upcomingDate={upcomingPrayer?.date}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.emptySchedule}>
                {isLoading ? <ActivityIndicator color={palette.brand} /> : null}
                <Text style={styles.emptyScheduleText}>
                  {isLoading ? "Retrieving prayer times" : "Choose a zone, then refresh the timetable."}
                </Text>
              </View>
            )}

            <Pressable
              accessibilityHint="Opens the official JAKIM e-Solat website"
              accessibilityLabel="Open official JAKIM e-Solat prayer-time source"
              accessibilityRole="link"
              onPress={() => void Linking.openURL(ESOLAT_SOURCE_URL)}
              style={({ pressed }) => [styles.cardSourceLine, pressed && styles.pressed]}
            >
              <Ionicons color={palette.muted} name="cloud-outline" size={12} />
              <Text style={styles.cardSourceText}>Source:</Text>
              <Text style={styles.cardSourceLink}>e-solat.gov.my</Text>
              <Ionicons color={palette.muted} name="open-outline" size={11} />
            </Pressable>
          </View>

          <View style={styles.sunnahSection}>
            <View style={styles.sunnahSectionHeader}>
              <View style={styles.sunnahSectionCopy}>
                <Text style={styles.sunnahSectionTitle}>Upcoming Sunnah</Text>
                <Text style={styles.sunnahSectionSubtitle}>Next 60 days and eclipse prayers</Text>
              </View>
              <View style={styles.sunnahSectionIcon}>
                {isSunnahLoading ? (
                  <ActivityIndicator color={palette.brand} size="small" />
                ) : (
                  <Ionicons color={palette.brand} name="moon-outline" size={20} />
                )}
              </View>
            </View>

            {sunnahObservances.map((observation) => (
              <SunnahObservationRow
                key={observation.id}
                now={now}
                observation={observation}
                palette={palette}
                styles={styles}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      <ZonePickerSheet
        isLocating={isLocating}
        locationMessage={locationMessage}
        manualZone={manualZone}
        onClose={() => {
          setIsZoneSheetOpen(false);
          setLocationMessage(null);
          setManualZone("");
          setZoneQuery("");
        }}
        onCurrentLocation={handleCurrentLocation}
        onManualZoneChange={setManualZone}
        onManualZoneSubmit={handleManualZone}
        onSelectZone={handleZoneSelection}
        onZoneQueryChange={setZoneQuery}
        palette={palette}
        query={zoneQuery}
        selectedCode={settings.zone}
        locationMode={settings.locationMode}
        styles={styles}
        visible={isZoneSheetOpen}
        zones={visibleZones}
      />

      <SettingsSheet
        onClose={() => setIsSettingsSheetOpen(false)}
        onThemeChange={setTheme}
        palette={palette}
        selectedTheme={settings.theme}
        styles={styles}
        visible={isSettingsSheetOpen}
      />
    </SafeAreaView>
  );
}

type PrayerTileProps = {
  day: PrayerDay;
  enabled: boolean;
  onReminderChange: (enabled: boolean) => void;
  palette: Palette;
  prayer: PrayerKey;
  remindersEnabled: boolean;
  styles: ReturnType<typeof createStyles>;
  upcomingDate: Date | undefined;
};

function PrayerTile({
  day,
  enabled,
  onReminderChange,
  palette,
  prayer,
  remindersEnabled,
  styles,
  upcomingDate,
}: PrayerTileProps) {
  const metadata = PRAYERS.find((item) => item.key === prayer);
  const prayerDate = getPrayerDate(day, day[prayer]);
  const isUpcoming = prayerDate?.getTime() === upcomingDate?.getTime();
  const reminderIsActive = remindersEnabled && enabled;

  if (!metadata) {
    return null;
  }

  return (
    <Pressable
      accessibilityLabel={`${enabled ? "Disable" : "Enable"} ${metadata.label} reminder`}
      accessibilityRole="button"
      accessibilityState={{ selected: enabled }}
      onPress={() => onReminderChange(!enabled)}
      style={({ pressed }) => [
        styles.prayerTile,
        isUpcoming && styles.upcomingPrayerTile,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.prayerTileTopLine}>
        <Ionicons
          color={isUpcoming ? palette.brand : palette.muted}
          name={PRAYER_ICONS[prayer]}
          size={18}
        />
        <Ionicons
          color={reminderIsActive ? palette.brand : palette.border}
          name={reminderIsActive ? "notifications" : "notifications-outline"}
          size={15}
        />
      </View>
      <Text style={styles.prayerTileName}>{metadata.label}</Text>
      <Text style={styles.prayerTileTime}>{formatPrayerTime(day[prayer])}</Text>
      {isUpcoming ? <Text style={styles.upcomingTileLabel}>Next</Text> : null}
    </Pressable>
  );
}

type SunnahObservationRowProps = {
  now: Date;
  observation: SunnahObservation;
  palette: Palette;
  styles: ReturnType<typeof createStyles>;
};

function SunnahObservationRow({ now, observation, palette, styles }: SunnahObservationRowProps) {
  const isEclipsePrayer = observation.kind === "prayer";
  const iconName = observation.id.startsWith("solar")
    ? "sunny-outline"
    : isEclipsePrayer
      ? "moon-outline"
      : "calendar-outline";

  return (
    <View style={[styles.sunnahObservationRow, isEclipsePrayer && styles.eclipsePrayerRow]}>
      <View style={[styles.sunnahObservationIcon, isEclipsePrayer && styles.eclipsePrayerIcon]}>
        <Ionicons color={isEclipsePrayer ? palette.accent : palette.brand} name={iconName} size={19} />
      </View>
      <View style={styles.sunnahObservationCopy}>
        <Text numberOfLines={1} style={styles.sunnahObservationTitle}>
          {observation.title}
        </Text>
        <Text numberOfLines={1} style={styles.sunnahObservationDetail}>
          {observation.detail}
        </Text>
      </View>
      <Text style={[styles.sunnahObservationDate, isEclipsePrayer && styles.eclipsePrayerDate]}>
        {formatSunnahDate(observation.date, now)}
      </Text>
    </View>
  );
}

type ZonePickerSheetProps = {
  isLocating: boolean;
  locationMode: "automatic" | "manual";
  locationMessage: string | null;
  manualZone: string;
  onClose: () => void;
  onCurrentLocation: () => void;
  onManualZoneChange: (value: string) => void;
  onManualZoneSubmit: () => void;
  onSelectZone: (zone: PrayerZone) => void;
  onZoneQueryChange: (value: string) => void;
  palette: Palette;
  query: string;
  selectedCode: string;
  styles: ReturnType<typeof createStyles>;
  visible: boolean;
  zones: PrayerZone[];
};

function ZonePickerSheet({
  isLocating,
  locationMode,
  locationMessage,
  manualZone,
  onClose,
  onCurrentLocation,
  onManualZoneChange,
  onManualZoneSubmit,
  onSelectZone,
  onZoneQueryChange,
  palette,
  query,
  selectedCode,
  styles,
  visible,
  zones,
}: ZonePickerSheetProps) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.modalRoot}>
        <Pressable onPress={onClose} style={styles.sheetScrim} />
        <SafeAreaView edges={["bottom"]} style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Prayer location</Text>
              <Text style={styles.sheetSubtitle}>JAKIM zones across Malaysia</Text>
            </View>
            <Pressable
              accessibilityLabel="Close location picker"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onClose}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Ionicons color={palette.text} name="close" size={22} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
            <Pressable
              accessibilityRole="button"
              disabled={isLocating}
              onPress={onCurrentLocation}
              style={({ pressed }) => [
                styles.currentLocationButton,
                (pressed || isLocating) && styles.pressed,
              ]}
            >
              <View style={styles.currentLocationIconWrap}>
                {isLocating ? (
                  <ActivityIndicator color={palette.brand} size="small" />
                ) : (
                  <Ionicons color={palette.brand} name="locate-outline" size={21} />
                )}
              </View>
              <View style={styles.currentLocationCopy}>
                <Text style={styles.currentLocationTitle}>
                  {locationMode === "automatic" ? "Automatic location is on" : "Use automatic location"}
                </Text>
                <Text style={styles.currentLocationSubtitle}>
                  {locationMode === "automatic"
                    ? "Updates your JAKIM zone when the app opens"
                    : "Match and keep your nearest JAKIM zone updated"}
                </Text>
              </View>
              {locationMode === "automatic" && !isLocating ? (
                <Ionicons color={palette.brand} name="checkmark-circle" size={21} />
              ) : (
                <Ionicons color={palette.muted} name="chevron-forward" size={19} />
              )}
            </Pressable>

            {locationMessage ? <Text style={styles.locationMessage}>{locationMessage}</Text> : null}

            <Text style={styles.zoneListLabel}>Set a fixed location</Text>
            <View style={styles.searchField}>
              <Ionicons color={palette.muted} name="search-outline" size={20} />
              <TextInput
                autoCapitalize="words"
                autoCorrect={false}
                onChangeText={onZoneQueryChange}
                placeholder="Search city, state, or zone"
                placeholderTextColor={palette.muted}
                selectionColor={palette.brand}
                style={styles.searchInput}
                value={query}
              />
              {query ? (
                <Pressable accessibilityLabel="Clear zone search" onPress={() => onZoneQueryChange("")}>
                  <Ionicons color={palette.muted} name="close-circle" size={18} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.manualZoneLine}>
              <TextInput
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={5}
                onChangeText={onManualZoneChange}
                onSubmitEditing={onManualZoneSubmit}
                placeholder="Zone code"
                placeholderTextColor={palette.muted}
                returnKeyType="done"
                selectionColor={palette.brand}
                style={styles.manualZoneInput}
                value={manualZone}
              />
              <Pressable
                accessibilityLabel="Use entered zone code"
                accessibilityRole="button"
                onPress={onManualZoneSubmit}
                style={({ pressed }) => [styles.manualZoneButton, pressed && styles.pressed]}
              >
                <Ionicons color={palette.heroText} name="arrow-forward" size={19} />
              </Pressable>
            </View>

            <Text style={styles.zoneListLabel}>
              {zones.length
                ? query.trim()
                  ? `${zones.length} matching ${zones.length === 1 ? "zone" : "zones"}`
                  : `${zones.length} JAKIM zones`
                : "No matching zones"}
            </Text>

            {zones.map((zone) => {
              const isSelected = zone.code === selectedCode;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  key={zone.code}
                  onPress={() => onSelectZone(zone)}
                  style={({ pressed }) => [
                    styles.zoneRow,
                    isSelected && styles.selectedZoneRow,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.zoneRowCopy}>
                    <Text numberOfLines={1} style={styles.zoneRowName}>
                      {zone.areas.join(", ")}
                    </Text>
                    <Text numberOfLines={1} style={styles.zoneRowState}>
                      {zone.code} · {zone.state}
                    </Text>
                  </View>
                  {isSelected ? (
                    <Ionicons color={palette.brand} name="checkmark-circle" size={21} />
                  ) : (
                    <Ionicons color={palette.muted} name="chevron-forward" size={18} />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

type SettingsSheetProps = {
  onClose: () => void;
  onThemeChange: (theme: ThemePreference) => void;
  palette: Palette;
  selectedTheme: ThemePreference;
  styles: ReturnType<typeof createStyles>;
  visible: boolean;
};

function SettingsSheet({
  onClose,
  onThemeChange,
  palette,
  selectedTheme,
  styles,
  visible,
}: SettingsSheetProps) {
  const options: { label: string; value: ThemePreference }[] = [
    { label: "System", value: "system" },
    { label: "Light", value: "light" },
    { label: "Dark", value: "dark" },
  ];

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.modalRoot}>
        <Pressable onPress={onClose} style={styles.sheetScrim} />
        <SafeAreaView edges={["bottom"]} style={styles.settingsSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Appearance</Text>
              <Text style={styles.sheetSubtitle}>Choose how the app looks</Text>
            </View>
            <Pressable
              accessibilityLabel="Close appearance settings"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onClose}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Ionicons color={palette.text} name="close" size={22} />
            </Pressable>
          </View>

          <View style={styles.settingsContent}>
            <Text style={styles.settingLabel}>Color mode</Text>
            <View style={styles.themeSegmentedControl}>
              {options.map((option) => {
                const isSelected = option.value === selectedTheme;
                const icon =
                  option.value === "system"
                    ? "phone-portrait-outline"
                    : option.value === "light"
                      ? "sunny-outline"
                      : "moon-outline";
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    key={option.value}
                    onPress={() => onThemeChange(option.value)}
                    style={({ pressed }) => [
                      styles.themeSegment,
                      isSelected && styles.selectedThemeSegment,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      color={isSelected ? palette.heroText : palette.muted}
                      name={icon}
                      size={18}
                    />
                    <Text style={[styles.themeSegmentText, isSelected && styles.selectedThemeSegmentText]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.settingsSourceLine}>
              <Ionicons color={palette.brand} name="information-circle-outline" size={20} />
              <Text style={styles.settingsSourceText}>
                Source: e-solat.gov.my.
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function formatClock(date: Date): string {
  return new Intl.DateTimeFormat("en-MY", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatToday(date: Date): string {
  return new Intl.DateTimeFormat("en-MY", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function formatFullDay(date: Date): string {
  return new Intl.DateTimeFormat("en-MY", {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatSunnahDate(date: Date, now: Date): string {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const eventDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (eventDate.getTime() === today.getTime()) {
    return "Today";
  }

  if (eventDate.getTime() === tomorrow.getTime()) {
    return "Tomorrow";
  }

  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
  };

  if (date.getFullYear() !== now.getFullYear()) {
    options.year = "numeric";
  }

  return new Intl.DateTimeFormat("en-MY", options).format(date);
}

function formatUpdateTime(updatedAt: number | null, now: Date): string {
  if (!updatedAt) {
    return "Fetching";
  }

  const elapsedMinutes = Math.max(0, Math.floor((now.getTime() - updatedAt) / 60_000));

  if (elapsedMinutes === 0) {
    return "Just now";
  }

  if (elapsedMinutes < 60) {
    return `${elapsedMinutes} min ago`;
  }

  return "Earlier today";
}

function createStyles(palette: Palette) {
  return StyleSheet.create({
    safeArea: {
      backgroundColor: palette.background,
      flex: 1,
    },
    loadingScreen: {
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
    },
    startupMark: {
      alignItems: "center",
      backgroundColor: palette.brandSoft,
      borderRadius: 8,
      height: 58,
      justifyContent: "center",
      width: 58,
    },
    backgroundRule: {
      backgroundColor: palette.pattern,
      bottom: 0,
      opacity: 0.55,
      position: "absolute",
      right: 20,
      top: 0,
      width: 1,
    },
    scrollContent: {
      paddingBottom: 28,
      paddingHorizontal: 16,
      paddingTop: 6,
    },
    contentColumn: {
      alignSelf: "center",
      gap: 12,
      maxWidth: 720,
      width: "100%",
    },
    topBar: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    topBarCopy: {
      flex: 1,
      minWidth: 0,
    },
    brandLabel: {
      color: palette.brand,
      fontSize: 10,
      fontWeight: "800",
    },
    todayLabel: {
      color: palette.text,
      fontFamily: Platform.select({ android: "serif", ios: "Georgia", default: "serif" }),
      fontSize: 20,
      fontWeight: "700",
      marginTop: 1,
    },
    topActions: {
      flexDirection: "row",
      gap: 6,
      marginLeft: 10,
    },
    iconButton: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      height: 38,
      justifyContent: "center",
      width: 38,
    },
    pressed: {
      opacity: 0.7,
    },
    locationChooser: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      minHeight: 52,
      paddingHorizontal: 12,
    },
    locationIconWrap: {
      alignItems: "center",
      backgroundColor: palette.brandSoft,
      borderRadius: 8,
      height: 32,
      justifyContent: "center",
      marginRight: 10,
      width: 32,
    },
    locationCopy: {
      flex: 1,
      minWidth: 0,
    },
    locationName: {
      color: palette.text,
      flexShrink: 1,
      fontSize: 14,
      fontWeight: "700",
    },
    locationCode: {
      color: palette.muted,
      fontSize: 11,
      fontWeight: "600",
      marginTop: 1,
    },
    hero: {
      borderRadius: 8,
      minHeight: 94,
      overflow: "hidden",
      padding: 14,
    },
    heroMainLine: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    heroTimeBlock: {
      alignItems: "flex-end",
      marginLeft: 12,
    },
    heroLabelWrap: {
      alignItems: "center",
      flexDirection: "row",
      gap: 6,
    },
    heroEyebrow: {
      color: palette.heroMuted,
      fontSize: 10,
      fontWeight: "800",
    },
    heroCountdown: {
      backgroundColor: "rgba(255, 255, 255, 0.16)",
      borderRadius: 6,
      color: palette.heroText,
      fontSize: 11,
      fontWeight: "700",
      overflow: "hidden",
      marginTop: 3,
      paddingHorizontal: 7,
      paddingVertical: 3,
    },
    heroPrayer: {
      color: palette.heroText,
      fontFamily: Platform.select({ android: "serif", ios: "Georgia", default: "serif" }),
      fontSize: 24,
      fontWeight: "700",
      marginTop: 3,
    },
    heroTime: {
      color: palette.heroText,
      fontSize: 18,
      fontWeight: "700",
    },
    heroFooter: {
      alignItems: "center",
      flexDirection: "row",
      gap: 7,
      marginTop: 5,
    },
    heroDivider: {
      backgroundColor: "rgba(255, 255, 255, 0.32)",
      height: 1,
      width: 14,
    },
    heroFooterText: {
      color: palette.heroMuted,
      fontSize: 11,
      fontWeight: "600",
    },
    heroFallback: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      gap: 10,
      justifyContent: "center",
      minHeight: 94,
      padding: 14,
    },
    heroFallbackText: {
      color: palette.muted,
      fontSize: 15,
      fontWeight: "600",
    },
    errorBanner: {
      alignItems: "center",
      backgroundColor: palette.errorSoft,
      borderColor: palette.error,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      gap: 10,
      minHeight: 54,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    errorText: {
      color: palette.error,
      flex: 1,
      fontSize: 13,
      fontWeight: "600",
    },
    sectionHeading: {
      alignItems: "flex-end",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    sectionTitle: {
      color: palette.text,
      fontSize: 20,
      fontWeight: "800",
    },
    sectionSubtitle: {
      color: palette.muted,
      fontSize: 13,
      marginTop: 3,
    },
    updatedText: {
      color: palette.muted,
      fontSize: 12,
      fontWeight: "600",
      marginBottom: 2,
      marginLeft: 12,
    },
    dayNavigator: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      height: 50,
      paddingHorizontal: 5,
    },
    dayNavigationButton: {
      alignItems: "center",
      borderRadius: 6,
      height: 36,
      justifyContent: "center",
      width: 36,
    },
    disabledDayNavigationButton: {
      opacity: 0.55,
    },
    dayNavigatorCopy: {
      alignItems: "center",
      flex: 1,
      minWidth: 0,
    },
    dayNavigatorTitle: {
      color: palette.text,
      fontSize: 14,
      fontWeight: "800",
    },
    dayNavigatorSubtitle: {
      color: palette.muted,
      fontSize: 11,
      marginTop: 1,
    },
    scheduleSurface: {
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      overflow: "hidden",
      padding: 10,
    },
    compactScheduleHeader: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      minHeight: 36,
      paddingBottom: 8,
    },
    compactScheduleCopy: {
      flex: 1,
      minWidth: 0,
      paddingRight: 8,
    },
    reminderToggle: {
      alignItems: "center",
      flexDirection: "row",
      gap: 6,
    },
    prayerGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      justifyContent: "space-between",
    },
    prayerTile: {
      backgroundColor: palette.surfaceSubtle,
      borderColor: "transparent",
      borderRadius: 7,
      borderWidth: 1,
      height: 72,
      justifyContent: "space-between",
      padding: 9,
      width: "48%",
    },
    upcomingPrayerTile: {
      backgroundColor: palette.brandSoft,
      borderColor: palette.brand,
    },
    prayerTileTopLine: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    prayerTileName: {
      color: palette.text,
      fontSize: 12,
      fontWeight: "800",
      marginTop: 3,
    },
    prayerTileTime: {
      color: palette.text,
      fontSize: 13,
      fontWeight: "800",
      marginTop: 1,
    },
    upcomingTileLabel: {
      color: palette.brandDeep,
      fontSize: 9,
      fontWeight: "800",
      position: "absolute",
      right: 8,
      top: 34,
    },
    prayerState: {
      color: palette.muted,
      fontSize: 12,
      marginTop: 3,
    },
    upcomingPrayerState: {
      color: palette.brandDeep,
      fontWeight: "700",
    },
    prayerTime: {
      color: palette.text,
      fontSize: 14,
      fontWeight: "800",
      marginHorizontal: 10,
    },
    emptySchedule: {
      alignItems: "center",
      gap: 10,
      justifyContent: "center",
      minHeight: 156,
      paddingHorizontal: 24,
    },
    emptyScheduleText: {
      color: palette.muted,
      fontSize: 14,
      fontWeight: "600",
      textAlign: "center",
    },
    cardSourceLine: {
      alignItems: "center",
      borderTopColor: palette.border,
      borderTopWidth: 1,
      flexDirection: "row",
      gap: 4,
      justifyContent: "center",
      marginTop: 8,
      paddingTop: 7,
    },
    cardSourceText: {
      color: palette.muted,
      fontSize: 10,
      fontWeight: "600",
    },
    cardSourceLink: {
      color: palette.brand,
      fontSize: 10,
      fontWeight: "800",
    },
    sunnahSection: {
      gap: 8,
      paddingTop: 4,
    },
    sunnahSectionHeader: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
    },
    sunnahSectionCopy: {
      flex: 1,
      minWidth: 0,
      paddingRight: 10,
    },
    sunnahSectionTitle: {
      color: palette.text,
      fontSize: 18,
      fontWeight: "800",
    },
    sunnahSectionSubtitle: {
      color: palette.muted,
      fontSize: 12,
      marginTop: 2,
    },
    sunnahSectionIcon: {
      alignItems: "center",
      backgroundColor: palette.brandSoft,
      borderRadius: 6,
      height: 34,
      justifyContent: "center",
      width: 34,
    },
    sunnahObservationRow: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      minHeight: 66,
      paddingHorizontal: 10,
      paddingVertical: 9,
    },
    eclipsePrayerRow: {
      backgroundColor: palette.accentSoft,
      borderColor: palette.accent,
    },
    sunnahObservationIcon: {
      alignItems: "center",
      backgroundColor: palette.brandSoft,
      borderRadius: 7,
      height: 38,
      justifyContent: "center",
      marginRight: 10,
      width: 38,
    },
    eclipsePrayerIcon: {
      backgroundColor: palette.surface,
    },
    sunnahObservationCopy: {
      flex: 1,
      minWidth: 0,
      paddingRight: 8,
    },
    sunnahObservationTitle: {
      color: palette.text,
      fontSize: 14,
      fontWeight: "800",
    },
    sunnahObservationDetail: {
      color: palette.muted,
      fontSize: 12,
      marginTop: 3,
    },
    sunnahObservationDate: {
      color: palette.brand,
      fontSize: 12,
      fontWeight: "800",
      textAlign: "right",
    },
    eclipsePrayerDate: {
      color: palette.accent,
    },
    dataSourceText: {
      color: palette.muted,
      fontSize: 12,
      fontWeight: "600",
    },
    modalRoot: {
      flex: 1,
      justifyContent: "flex-end",
    },
    sheetScrim: {
      backgroundColor: palette.overlay,
      bottom: 0,
      left: 0,
      position: "absolute",
      right: 0,
      top: 0,
    },
    sheet: {
      backgroundColor: palette.surface,
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
      maxHeight: "91%",
      overflow: "hidden",
    },
    settingsSheet: {
      backgroundColor: palette.surface,
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
      overflow: "hidden",
    },
    sheetHandle: {
      alignSelf: "center",
      backgroundColor: palette.border,
      borderRadius: 2,
      height: 4,
      marginTop: 8,
      width: 38,
    },
    sheetHeader: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    sheetTitle: {
      color: palette.text,
      fontFamily: Platform.select({ android: "serif", ios: "Georgia", default: "serif" }),
      fontSize: 23,
      fontWeight: "700",
    },
    sheetSubtitle: {
      color: palette.muted,
      fontSize: 13,
      marginTop: 3,
    },
    sheetContent: {
      gap: 14,
      paddingBottom: 26,
      paddingHorizontal: 20,
    },
    currentLocationButton: {
      alignItems: "center",
      backgroundColor: palette.brandSoft,
      borderRadius: 8,
      flexDirection: "row",
      minHeight: 72,
      paddingHorizontal: 14,
    },
    currentLocationIconWrap: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderRadius: 8,
      height: 42,
      justifyContent: "center",
      marginRight: 12,
      width: 42,
    },
    currentLocationCopy: {
      flex: 1,
      minWidth: 0,
    },
    currentLocationTitle: {
      color: palette.text,
      fontSize: 15,
      fontWeight: "800",
    },
    currentLocationSubtitle: {
      color: palette.muted,
      fontSize: 12,
      marginTop: 3,
    },
    locationMessage: {
      color: palette.muted,
      fontSize: 13,
      lineHeight: 19,
      paddingHorizontal: 2,
    },
    searchField: {
      alignItems: "center",
      backgroundColor: palette.surfaceSubtle,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      height: 50,
      paddingHorizontal: 13,
    },
    searchInput: {
      color: palette.text,
      flex: 1,
      fontSize: 15,
      height: "100%",
      marginLeft: 9,
      paddingVertical: 0,
    },
    manualZoneLine: {
      flexDirection: "row",
      gap: 8,
    },
    manualZoneInput: {
      backgroundColor: palette.surfaceSubtle,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      color: palette.text,
      flex: 1,
      fontSize: 14,
      fontWeight: "700",
      height: 46,
      paddingHorizontal: 13,
    },
    manualZoneButton: {
      alignItems: "center",
      backgroundColor: palette.brand,
      borderRadius: 8,
      height: 46,
      justifyContent: "center",
      width: 50,
    },
    zoneListLabel: {
      color: palette.muted,
      fontSize: 12,
      fontWeight: "800",
      marginTop: 3,
    },
    zoneRow: {
      alignItems: "center",
      borderBottomColor: palette.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      minHeight: 68,
      paddingHorizontal: 2,
      paddingVertical: 10,
    },
    selectedZoneRow: {
      backgroundColor: palette.brandSoft,
      borderRadius: 8,
      borderBottomWidth: 0,
      paddingHorizontal: 10,
    },
    zoneRowCopy: {
      flex: 1,
      minWidth: 0,
      paddingRight: 12,
    },
    zoneRowName: {
      color: palette.text,
      fontSize: 14,
      fontWeight: "700",
    },
    zoneRowState: {
      color: palette.muted,
      fontSize: 12,
      marginTop: 4,
    },
    settingsContent: {
      gap: 12,
      paddingBottom: 28,
      paddingHorizontal: 20,
    },
    settingLabel: {
      color: palette.muted,
      fontSize: 12,
      fontWeight: "800",
    },
    themeSegmentedControl: {
      backgroundColor: palette.surfaceSubtle,
      borderColor: palette.border,
      borderRadius: 8,
      borderWidth: 1,
      flexDirection: "row",
      gap: 4,
      padding: 4,
    },
    themeSegment: {
      alignItems: "center",
      borderRadius: 6,
      flex: 1,
      flexDirection: "row",
      gap: 6,
      height: 42,
      justifyContent: "center",
      minWidth: 0,
    },
    selectedThemeSegment: {
      backgroundColor: palette.brand,
    },
    themeSegmentText: {
      color: palette.muted,
      fontSize: 13,
      fontWeight: "800",
    },
    selectedThemeSegmentText: {
      color: palette.heroText,
    },
    settingsSourceLine: {
      alignItems: "flex-start",
      backgroundColor: palette.brandSoft,
      borderRadius: 8,
      flexDirection: "row",
      gap: 9,
      marginTop: 8,
      padding: 14,
    },
    settingsSourceText: {
      color: palette.text,
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
    },
  });
}