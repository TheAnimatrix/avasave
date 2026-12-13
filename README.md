# avasave

A private place for the reels, posts, videos and links you want to come back to.
Your library stays on the phone. There is no account and no server.

Built with Svelte 5, Vite, TypeScript and Capacitor 7. App ID: `com.avarnic.avasave`.

## What it does

- Save a link: paste it or share it from Instagram, YouTube, TikTok, Chrome and others ("Save to avasave" in the share menu).
- It works out the type (reel, post, TikTok, video, link) and tries to fetch the title, creator and picture. If that fails you type them in.
- Pick your own cover picture, a category, a note and tags. Tags are suggested on the phone from the words in the title.
- Categories with their own color. Add, rename, recolor or delete them. A category's page is filled with its color at the top, fading into the page behind its saves. Text switches to a light color on dark custom colors so it stays readable.
- Search titles, tags, places, categories and notes, with type and tag filters and three sort orders.
- Favorites, sub-topics, notes to future you, reminders and a weekly nudge (phone notifications).
- Add a place to a save (search or tap the map). See all places on the Map tab, with "Near me".
- Home: logo and name, a round person button (opens the Library screen), "Your library" with the number of saves, a search field, a "What hurts?" chip, "From your library" with Today's pick, the category tiles and Recently saved.
- "What hurts?" shows when saves have body-part sub-topics (any sub-topic in a Physio-like category, or words like knee, hip, back anywhere). It counts those saves and opens a list you can filter by body part.
- Today's pick is one save chosen at random for the day. It stays the same all day and changes the next day.
- Library screen (the person button on Home): counts, weekly nudge, Back up and Restore.

## Moving around

- Pages (a save, a category, the Library screen) slide in from the right and slide back out on Back. Tabs fade across with a small shift.
- Pages and tabs stay open underneath, so going back returns to the same scroll position. The Map tab keeps its map.
- A screen that is sliding in or out takes no taps, so a quick second tap cannot land on the wrong screen.
- The Android back button closes, in order: a dialog, a sheet, the top page, then any tab other than Home. On Home it puts the app in the background.
- With "Remove animations" (reduced motion) turned on in the phone's settings, screens switch with no movement.

## Backup and restore

- **Back up now** writes one readable file, `avasave-backup-YYYY-MM-DD.json`, with every save, note, tag, place, category and custom cover picture inside it. The phone share menu opens so you can send it to Drive, WhatsApp, email or Files.
- **Restore from file** opens a backup file and asks:
  - **Merge**: keeps what you have and adds what is new. If the same save is in both, the newer one wins.
  - **Replace**: swaps your whole library for the backup.

## Run it on a computer

Needs Node 22 or newer.

```bash
npm ci
npm run dev            # open the address it prints
npm run check          # type check
```

Add `?seed=1` to the address to fill an empty library with sample saves, or use "Add sample saves" on the Library screen.
Sample saves only exist in `npm run dev`. The built app (and the APK) has no sample data: a fresh install starts with the 8 empty categories.
The sample saves are made up; their links point at nothing real and their pictures are drawn in code.
Add `?share=<text>` to test the share flow in the browser. Escape acts as the Android back button.

## Build the Android app

Needs Node 22 or newer, JDK 21 and the Android SDK (platform 35).
Tell Gradle where the SDK is with `ANDROID_HOME` or an `android/local.properties` file (`sdk.dir=/path/to/Android/Sdk`).

```bash
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

## Install the APK on a phone

1. Copy `app-debug.apk` to the phone (USB, Drive, or a chat with yourself).
2. Open it on the phone. Allow "install unknown apps" for the app you opened it from, when asked.
3. Or, with USB debugging on: `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`

## Sizes and the phone's font setting

Every size in the CSS is set for a phone 360 CSS px wide (1440 device px at 4 device px per CSS px).
Sizes are fixed CSS px, like Android dp, and widths stretch, so a phone with a smaller or larger display size setting (411 or 480 CSS px wide) gets the same sizes with more room.
Category tiles and cards grow with their text instead of using fixed inner heights, so another font or text size never makes the label run into the pictures.
The font (Manrope) is bundled with the app and loads in the Android WebView; no network is needed.
Android's WebView normally multiplies all text by the phone's font size setting. `MainActivity` sets the WebView text zoom to 100%, so the layout stays as designed.
It also draws edge to edge (behind the status bar and gesture bar) and passes their heights to the CSS as `--ins-top` and `--ins-bottom`.
When the keyboard opens it shrinks the web view, so the field you type in stays visible.

## App icon

`src/components/Logo.svelte` draws the logo. The Android launcher icon is the same drawing: an adaptive icon (`res/drawable/ic_launcher_foreground.xml` on a #141414 background, plus a one-color version for themed icons) and PNGs for older Android versions.

## iOS

`npx cap add ios` then open the project in Xcode on a Mac. The share menu entry on iOS needs a Share Extension, which is not built yet.

## Where the data lives

- Phone: one JSON file in the app's private storage (`avasave-library.json`). Android's cloud backup is turned off for the app; use Back up now to keep a copy.
- Browser: IndexedDB.

## What goes over the network

There is no avasave server and no analytics. The app only talks to other sites when you use a feature that needs them:

- **Link previews**: when you save a link, the app loads that link's page to read its title, creator and picture. For YouTube, TikTok and Vimeo links it asks that site's public oEmbed address about the link. The picture is downloaded and kept on the phone.
- **Map and places**: map pictures come from OpenStreetMap's tile servers. Place search sends what you type, and tapping the map sends that spot, to OpenStreetMap's Nominatim service.
- **Near me** reads the phone's location to center the map. The location itself is not sent anywhere, but the map pictures for that area are loaded.
- **Opening a save** opens the original link in its app or the browser.

These requests go straight from the phone to those sites. They send a normal browser user agent, except Instagram pages, which are asked for with a link-preview user agent, and place search, which names the app. Nothing else about your library, notes, tags or reminders leaves the phone unless you share a backup file yourself.

## License

avasave is free software, licensed under the GNU General Public License, version 3 only (GPL-3.0-only). See [LICENSE](LICENSE).

Third-party parts keep their own licenses. They are installed by `npm ci` or Gradle, not stored in this repository, except the Gradle wrapper (`android/gradle/wrapper`, Apache-2.0) and the Capacitor Android project template files (MIT):

- Svelte, Vite, Capacitor and most build tools: MIT
- Leaflet (maps): BSD-2-Clause
- Manrope font (`@fontsource-variable/manrope`, bundled into the app): SIL Open Font License 1.1
- Map data and tiles: © OpenStreetMap contributors, shown on the map as required by the ODbL
