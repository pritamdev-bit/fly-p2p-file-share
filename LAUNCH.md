# fly is live: send a file straight to the other computer

Cloud transfer tools ask you to upload a file before the other person can download it. That means an account, a storage quota, a wait, and a copy of your file sitting on someone else's server.

fly takes the upload out of the middle.

Pick a file or a folder, share the code, and the other computer pulls it directly from yours. No account. No cloud storage. No upload step.

## What it does

- Sends files and folders between Windows, Linux, and macOS.
- Connects directly when the network allows it, and falls back to an encrypted relay when it does not.
- Encrypts the transfer end to end with QUIC TLS. The relay cannot see file names or contents.
- Lets you share a short code, a QR code, or a link.
- Resumes a transfer after a pause, a dropped connection, or an app restart.
- Stops sharing after the first download, or after a time limit you choose.
- Shows a match code so both sides can confirm they are talking to the right sender.

## How it works

1. Choose a file or folder in the app.
2. Send the code to one person you trust.
3. They paste the code, scan the QR, or open the link.
4. The file moves from your computer to theirs.

If a direct path is available, the bytes go straight between the two machines. If not, they pass through a relay, still encrypted. The relay sees connection metadata such as endpoint IDs, IP addresses, timing, and byte counts. It does not see file names or file contents.

## Platforms

- Windows: beta. NSIS and MSI installers.
- Linux: beta. AppImage, `.deb`, `.rpm`, and an Arch pacman package.
- macOS: alpha. Universal DMG for Apple Silicon and Intel.

The builds are currently unsigned. Windows SmartScreen and macOS Gatekeeper will warn on first launch. The macOS build is alpha because signing and notarization are not finished yet.

## Download

https://getfly.space/download

The site detects your OS and shows the right build first. Every release is also mirrored on GitHub Releases, with SHA-256 checksums, a CycloneDX SBOM, and Sigstore bundles.

Arch users can install from the fly pacman repo:

```ini
[fly]
SigLevel = Optional TrustAll
Server = https://downloads.getfly.space/arch/x86_64
```

```bash
sudo pacman -Syu fly-bin
```

## Built with

fly is a Tauri app with a Rust networking core. It uses iroh for QUIC connections, hole punching, relay fallback, and content-addressed transfers. The UI is React and TypeScript. The release pipeline builds on Windows, Linux, and macOS, signs artifacts with Sigstore, and publishes installers to Cloudflare R2.

The code is on GitHub:

https://github.com/pritamdev-bit/fly-p2p-file-share

## Privacy

- No account and no cloud storage.
- Files are never uploaded to a fly server.
- The relay sees metadata, not file contents.
- The app does not include analytics.
- The website uses Cloudflare Web Analytics, which is cookie-less and reports only aggregate traffic.

Read the full privacy note:

https://getfly.space/privacy

## Feedback

fly is still early. If something breaks, or a network path does not work, send the details to hello@getfly.space or open an issue on GitHub. Diagnostics in the app can copy a safe report with no codes or file paths.

---

## Short version for social

fly is live: send a file straight to the other computer.

No account. No cloud upload. Direct when possible, encrypted relay when not. Windows, Linux, and macOS.

Download: https://getfly.space/download

## Short version for Show HN

Show HN: fly, direct file transfer between two computers

I built fly because sending a file should not require uploading it to someone else's server first. You pick a file, share a code or QR, and the other computer pulls it directly from yours. If a direct path is not available, it falls back to an encrypted relay. No account, no cloud storage, no upload step.

It is a Tauri app with a Rust networking core built on iroh. Windows and Linux are beta, macOS is alpha, and the builds are unsigned for now. The site is at https://getfly.space and the code is on GitHub.

I would especially like feedback on strict networks, firewalls, and large transfers.
