# Sunnah Reminder

An Expo prayer-time app for Android and iOS. It shows a live JAKIM e-Solat weekly timetable, lets people choose a Malaysian prayer zone or match their current location, and schedules local reminders for selected prayers.

## Features

- Live prayer times from the JAKIM e-Solat API
- Searchable Malaysian JAKIM zone picker with a manual zone-code option
- Automatic current-location matching through device geocoding
- Per-prayer local reminders for Fajr, Dhuhr, Asr, Maghrib, and Isha
- Light, dark, and system appearance modes
- Cached timetable and preferences for a useful offline fallback

## Run locally

```sh
npm install
npm start
```

Then open the Expo development server in an Android emulator, iOS simulator, or on a device. Platform shortcuts are also available:

```sh
npm run android
npm run ios
npm run web
```

## Native reminders and location

The project includes `expo-notifications` and `expo-location` config plugins. Create a native development build or a production build after installing the project so the iOS and Android permission declarations are included:

```sh
npx expo run:android
npx expo run:ios
```

Open the location picker and choose **Use automatic location** to match the nearest JAKIM zone. That mode is saved and checks the device location whenever the app opens or returns to the foreground. Search, select a zone from the list, or enter a zone code to save a fixed manual location instead.

Enable reminders from the timetable and select the individual prayers to schedule. The app schedules upcoming notifications from the current weekly timetable and refreshes that schedule whenever fresh data is loaded.

## Data source

Prayer times are fetched from JAKIM's e-Solat endpoint:

```text
https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat
```

The zone catalog follows the reference data published by [acfatah/jakim-esolat-api](https://github.com/acfatah/jakim-esolat-api). JAKIM may change its service or timetable data without notice.