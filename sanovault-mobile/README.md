# SanoVault Mobile

Flutter client for the SanoVault family folder: a Cupertino app for iOS, Android and macOS that talks to the API in [`../sanovault-web`](../sanovault-web) (default `https://www.sanovault.com`).

Scope, architecture and open work: [PLAN.md](./PLAN.md). Shared design rules (palette, tabs, ordering): [../DESIGN.md](../DESIGN.md). Mac folder import: [../FOLDER-CHECK.md](../FOLDER-CHECK.md).

## What the app does

Home with one card per person; Reports (sorted by document date); a Log tab for symptoms and notes, blood pressure, height and weight, medicines and reports; medicines with photo scan; doctor packet; vaccinations; family sharing; offline cache and queue; share-sheet import from other apps (such as WhatsApp); Folder Check on macOS.

## Version

Prepared store release in `pubspec.yaml`: **4.1.1+411** (version name `4.1.1`, build number `411`). This sets iOS/macOS bundle version and Android version name/code through Flutter's build configuration. The iOS Share Extension uses the same version.

Release notes and packaging status: [4.1.1 / build 411](./releases/4.1.1+411.md).

## Run (debug)

```bash
cd sanovault-mobile
flutter pub get
flutter run                 # pick device
flutter run -d macos
```

Requires Flutter 3.47+ (Dart 3.13+). Sign in with an existing SanoVault account. Email / Google / magic link opens the website inside a system auth session, then returns here. Sign in with Apple needs the `com.sanovault.app` App ID and capability on the Apple Developer team.

To point at a local API:

```bash
flutter run --dart-define=API_URL=http://localhost:3001
```

## Test and analyze

```bash
flutter analyze
flutter test
```

## Source layout

```
lib/api/        HTTP client, models, endpoint wrappers (with the offline cache fallbacks)
lib/session/    Sign-in state, shared people list (PeopleStore), offline store and queue, preferences
lib/theme/      Palette tokens (SvColors) and Cupertino theme
lib/features/   One folder per area: home, reports, log, vitals, tracking, medicines, family, doctor, more, ...
lib/widgets/    Shared controls: person picker, page scaffold, date picker, PeopleAware mixin
ios/ShareExtension/   iOS share-sheet extension
```

## Store release builds

Refresh dependencies once, then apply the existing Apple PDF compatibility patches before native builds:

```bash
flutter pub get
dart run tool/remove_darwin_pdfium.dart
dart run tool/patch_pdfrx_coregraphics_sdk.dart
```

Build platforms sequentially and preserve completed artifacts outside `build/` before starting the next platform.

### Android (Play Store AAB)

1. Create an upload keystore (once):

```bash
keytool -genkey -v -keystore android/upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias sanovault
```

2. Copy `android/key.properties.example` to `android/key.properties` and fill in passwords / paths. Do not commit `key.properties` or `*.jks`.

3. Build (without this signing configuration, the release bundle is unsigned and cannot be submitted to Google Play):

```bash
flutter build appbundle --release
# output: build/app/outputs/bundle/release/app-release.aab
```

### iOS (App Store)

1. In Apple Developer: App ID `com.sanovault.app` with Sign in with Apple + App Group `group.com.sanovault.app`.
2. Share Extension App ID `com.sanovault.app.ShareExtension` with the same App Group.
3. Archive / IPA:

```bash
flutter build ipa --release --no-pub --export-options-plist=ios/ExportOptions-AppStore.plist
# output under build/ios/ipa/
```

Or open `ios/Runner.xcworkspace` in Xcode → Product → Archive → Distribute App.

### macOS (Mac App Store)

```bash
flutter build macos --release --no-pub
# app: build/macos/Build/Products/Release/SanoVault.app
```

Then archive/sign in Xcode (`macos/Runner.xcworkspace`) with the Mac App Store distribution profile for `com.sanovault.app`.
