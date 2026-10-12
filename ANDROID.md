# Android app & installable web app

The game ships three ways from this one codebase:

| Channel | Cost | How |
|---|---|---|
| **Installable web app (PWA)** | Free | Open the site, then *Install app* (Android/desktop Chrome) or *Share → Add to Home Screen* (iPhone). Plays offline after the first visit. |
| **Android APK** (GitHub Releases, itch.io, Amazon Appstore, Galaxy Store) | Free | Built by GitHub Actions on every `v*` tag. |
| **Google Play** | $25 one-time | Upload the `.aab` the same workflow builds. |

The Android app is a [Capacitor](https://capacitorjs.com) wrapper: `npm run build` produces `dist/`, and `npx cap sync android` copies it into `android/`. Everything (samples, fonts) is bundled, so the app works fully offline.

## One-time setup: the release key

Android only installs an update if it is signed with the **same key** as the version already installed, so create one key and keep it safe forever. If you lose it you can't ship updates to existing installs.

1. Create the keystore (any machine with Java installed):

   ```bash
   keytool -genkeypair -v -keystore piano-release.jks -alias piano \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

   Back up `piano-release.jks` and both passwords somewhere safe, such as a password manager. **Never commit it.**

2. Base64-encode it so it fits in a GitHub secret:

   ```bash
   base64 -w0 piano-release.jks > piano-release.jks.b64   # macOS: base64 -i piano-release.jks -o piano-release.jks.b64
   ```

3. In GitHub, go to **Settings → Secrets and variables → Actions → New repository secret** and add:

   | Secret | Value |
   |---|---|
   | `ANDROID_KEYSTORE_BASE64` | contents of `piano-release.jks.b64` |
   | `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
   | `ANDROID_KEY_ALIAS` | `piano` |
   | `ANDROID_KEY_PASSWORD` | the key password (same as the keystore password if you pressed Enter) |

Until these secrets exist, the workflow still runs but produces an unsigned **debug** APK. That's fine for trying the app on your own phone, but don't distribute it: every build has a different debug key, so players couldn't update.

## Releasing a version

1. Bump `"version"` in `package.json` (e.g. `2.1.0`) and commit.
2. Tag and push:

   ```bash
   git tag v2.1.0
   git push origin v2.1.0
   ```

3. The **Android build** workflow tests, builds, and signs the app, then creates a GitHub Release with `piano-memory-match-2.1.0.apk` attached. The `.aab` (for Google Play) is in the workflow run's artifacts.

Every push to `main` and every pull request also builds an APK you can download from the workflow run's **Artifacts** section.

## Publishing the APK for free

- **GitHub Releases**: done automatically. Share the release link; Android will ask the player to allow installing from their browser.
- **itch.io**: create a project, set *Kind of project* to *Downloadable*, upload the `.apk`, and tick *Android*.
- **Amazon Appstore** / **Samsung Galaxy Store**: free developer accounts; upload the `.apk`.

## Moving to Google Play later

1. Pay the one-time $25 at [play.google.com/console](https://play.google.com/console).
2. Create the app, then upload the `.aab` from a tagged build. Choose *Use Google-generated key* for Play App Signing; your key above becomes the *upload key*.
3. New personal developer accounts must run a **closed test with at least 12 testers for 14 days** before going to production.
4. Store listing needs: the icon (`assets/icon-only.png`, 512×512 export), a 1024×500 feature graphic, phone screenshots, a short and full description, and a **privacy policy URL**. The app collects no data, so the policy can say exactly that. Answer the Data safety form with *No data collected*. Vercel Analytics only runs on the website, not in the app.
5. Each upload needs a higher `versionCode`. The workflow uses the run number, so this happens automatically.

## Working on the Android app locally

Requires [Android Studio](https://developer.android.com/studio) (it bundles the SDK and Java 21).

```bash
npm run android:sync   # build the web app and copy it into android/
npm run android:open   # open the project in Android Studio, then press Run
```

Re-run `npm run android:sync` after every web change. To build a signed release locally, export the same four variables the workflow uses (`ANDROID_KEYSTORE_PATH` pointing at the `.jks` file, plus the three passwords/alias) before running `./gradlew assembleRelease` in `android/`.

### Changing the icon or splash screen

Edit the SVGs in `assets/`, render them to PNG (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`, `splash-dark.png`), then run `npm run assets:generate` and commit the regenerated `android/app/src/main/res` files. The web icons live in `public/`.

## What's native-specific

`src/lib/native.ts` handles the parts that only apply inside the app:

- **Back button**: pauses or resumes the game, goes back one screen, and exits from the main menu.
- **Auto-pause**: the game pauses when you switch away from the app (this also applies on the website when the tab is hidden).
- **Haptics**: a light tap on each flip, a success buzz on a match, and a strong one on winning.
- **Splash screen**: stays up until the game has rendered.
- **Edge-to-edge**: the app draws behind the status and navigation bars; `src/app.css` pads content with `env(safe-area-inset-*)`.

Both orientations are supported. The game board turns its grid sideways in portrait (for example, Expert's 8×4 becomes 4×8) and sizes cards to fill the screen.
