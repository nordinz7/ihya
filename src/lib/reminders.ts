import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

import { getPrayerDate, PRAYERS, type PrayerDay, type PrayerKey } from "./prayer-times";

const CHANNEL_ID = "prayer-reminders";
const MAX_SCHEDULED_REMINDERS = 60;
type NotificationsModule = typeof import("expo-notifications");

type ReminderSyncResult = {
  permissionGranted: boolean;
  scheduled: number;
};

export type ReminderPermissionResult = "granted" | "denied" | "unavailable";

let notificationsPromise: Promise<NotificationsModule | null> | undefined;
let notificationHandlerConfigured = false;

export async function requestReminderPermissions(): Promise<ReminderPermissionResult> {
  const notifications = await getNotifications();

  if (!notifications) {
    return "unavailable";
  }

  await configureNotificationChannel(notifications);
  const current = await notifications.getPermissionsAsync();

  if (current.granted) {
    return "granted";
  }

  const requested = await notifications.requestPermissionsAsync();
  return requested.granted ? "granted" : "denied";
}

export async function syncPrayerReminders(
  days: PrayerDay[],
  enabledPrayers: PrayerKey[],
  zone: string,
): Promise<ReminderSyncResult> {
  const notifications = await getNotifications();

  if (!notifications) {
    return { permissionGranted: false, scheduled: 0 };
  }

  await configureNotificationChannel(notifications);
  const permission = await notifications.getPermissionsAsync();

  if (!permission.granted) {
    return { permissionGranted: false, scheduled: 0 };
  }

  await notifications.cancelAllScheduledNotificationsAsync();
  const now = new Date();
  const reminders = days
    .flatMap((day) =>
      PRAYERS.filter((prayer) => enabledPrayers.includes(prayer.key)).map((prayer) => ({
        prayer,
        date: getPrayerDate(day, day[prayer.key]),
      })),
    )
    .filter((reminder): reminder is { prayer: (typeof PRAYERS)[number]; date: Date } =>
      Boolean(reminder.date && reminder.date.getTime() > now.getTime()),
    )
    .slice(0, MAX_SCHEDULED_REMINDERS);

  await Promise.all(
    reminders.map(({ prayer, date }) =>
      notifications.scheduleNotificationAsync({
        content: {
          title: `${prayer.label} prayer`,
          body: `It is time for ${prayer.label} in ${zone}.`,
          sound: "default",
          data: { prayer: prayer.key, zone },
        },
        trigger: {
          type: notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: CHANNEL_ID,
        },
      }),
    ),
  );

  return { permissionGranted: true, scheduled: reminders.length };
}

export async function clearPrayerReminders(): Promise<void> {
  const notifications = await getNotifications();

  if (notifications) {
    await notifications.cancelAllScheduledNotificationsAsync();
  }
}

async function getNotifications(): Promise<NotificationsModule | null> {
  if (Platform.OS === "web" || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    return null;
  }

  if (!notificationsPromise) {
    notificationsPromise = import("expo-notifications")
      .then((notifications) => {
        configureNotificationHandler(notifications);
        return notifications;
      })
      .catch(() => null);
  }

  return notificationsPromise;
}

function configureNotificationHandler(notifications: NotificationsModule): void {
  if (notificationHandlerConfigured) {
    return;
  }

  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  notificationHandlerConfigured = true;
}

async function configureNotificationChannel(notifications: NotificationsModule): Promise<void> {
  if (Platform.OS === "android") {
    await notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Prayer reminders",
      importance: notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 250, 180, 250],
      lightColor: "#0B8F68",
    });
  }
}