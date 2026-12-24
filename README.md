# Fly

**Send a file. Not your data.**

Fly is a direct file-transfer app for Windows, Linux, and macOS. Pick a file or folder, share a private code or link, and the other person receives it straight to their computer. No account, no cloud upload, no size limit.

- Website: https://getfly.space
- Download: https://getfly.space/download
- Microsoft Store: https://apps.microsoft.com/detail/9NWWW7JNBHBJ
- GitHub Releases: https://github.com/pritamdev-bit/fly-p2p-file-share/releases
- Privacy: https://getfly.space/privacy

## Features

- Direct device-to-device transfers, with automatic relay fallback when a direct connection is not possible.
- No account, no cloud storage, no upload.
- Any file size; folder transfers with a validated tree export.
- Pause and resume; resume after a dropped connection or an app restart.
- QR codes, share links, and `fly://` deep links.
- Windows Explorer context menu: right-click a file or folder and choose **Send with Fly**.
- Share expiry and one-download auto-stop.
- End-to-end encrypted transfers.
- Windows 10/11, Linux x64, and macOS 11+ (alpha).

## Download

### Windows

The Microsoft Store build is the primary Windows download:

**https://apps.microsoft.com/detail/9NWWW7JNBHBJ**

Direct installers remain available from the website and GitHub Releases:

- NSIS `.exe`
- MSI `.msi`

The Store build may be newer than the direct installers. Windows 10/11 and WebView2 are required.

The Store build adds **Send with Fly** to the Windows 11 context menu for files and folders. Direct installers add the same command under **Show more options** on Windows 11 (or directly in the context menu on Windows 10).

### Linux

- AppImage (portable; `chmod +x` before running)
- `.deb` for Debian/Ubuntu
- `.rpm` for Fedora/openSUSE
- Arch pacman package and repo; AUR recipe in `packaging/aur/fly-bin`

### macOS

Universal `.dmg` for Apple Silicon and Intel. The macOS build is alpha and unsigned; Gatekeeper warns on first launch.

## Microsoft Store

- Store listing: **Fly for Windows**
- Product ID: `9NWWW7JNBHBJ`
- The MSIX is built from the same app and signed by Microsoft after certification.
- CI uploads the unsigned Store package as the `microsoft-store-v<app-version>` Actions artifact. Upload that artifact to Partner Center; it is not attached to public GitHub Releases or R2.
- The MSIX build script maps app `X.Y.Z` to Store `(X+1).Y.Z.0` (for example, `0.1.5` → `1.1.5.0`).

## Build from source

### Prerequisites

- Node.js 22+
- Rust stable
- Tauri v2 platform prerequisites:
  - Windows: C++ Build Tools and WebView2
  - Linux: `webkit2gtk-4.1`, `libayatana-appindicator3`, `librsvg2`, `patchelf`, `libxdo`, `libssl`
  - macOS: Xcode

### App

```sh
cd p2p-share
npm install
npm run tauri dev
```

Release build:

```sh
npm run tauri build
```

### Microsoft Store MSIX

On Windows with the Windows SDK (`MakeAppx.exe`):

```powershell
.\packaging\msix\build.ps1
```

Use `-SkipBuild` only after a successful `npm run tauri build -- --no-bundle` in `p2p-share`. The output is in `p2p-share/src-tauri/target/release/bundle/msix/`.

### Website

The site is plain HTML/CSS/JS in `website/`. It is deployed as a Cloudflare Worker with static assets; every push to `main` redeploys it through Cloudflare's Git integration. Manual deploy:

```sh
npx wrangler deploy
```

See `website/README.md` for details.

## Release

Push a version tag or run the **Release** workflow manually:

```sh
git tag v0.1.5
git push origin v0.1.5
```

The workflow builds:

- Windows NSIS and MSI
- Linux deb, rpm, and AppImage
- macOS universal DMG
- Arch pacman package and repo
- Microsoft Store MSIX artifact (separate Actions artifact)

CI runs `cargo audit`; keep `serde_json` at `1.0.157` or newer.

## Project layout

```text
p2p-share/       Tauri v2 app (React/TypeScript + Rust)
website/         Static marketing site and download page
worker/          Cloudflare Worker for the download counter
packaging/       AUR, MSIX, and other packaging files
scripts/         Release and download-manifest scripts
wrangler.toml    Cloudflare Worker configuration
```

## Security

- No account and no cloud storage.
- Files go directly between devices when possible; the relay is a fallback and does not store files.
- Transfers are end-to-end encrypted.
- The website uses a first-party download counter; see the privacy policy for what the relay and site see.

## License

MIT. See [LICENSE](LICENSE).

Copyright (c) 2026 Pritam Mandal.

The MIT license covers the source code in this repository. The Fly name, logo, and marketing copy are not licensed under MIT.
