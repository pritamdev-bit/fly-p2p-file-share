# Fly for Windows

From the repo root on x64 Windows with the Windows SDK, Tauri build tools and npm dependencies installed, run

```powershell
.\packaging\msix\build.ps1
```

The script builds the release executable, then uses MakeAppx to produce an unsigned Store upload in `p2p-share/src-tauri/target/release/bundle/msix/`. Use `-SkipBuild` only immediately after a successful local `npm run tauri -- build --no-bundle` in `p2p-share`. The normal NSIS and MSI workflow stays separate.

The script maps app version X.Y.Z to Store version (X+1).Y.Z.0 to support 0.x releases. The Store reserves the fourth field. Increase the app version for subsequent releases. Check the identity and display name in Partner Center before uploading.

The MSIX also includes `FlyShellExtension.dll`, a packaged `IExplorerCommand` COM server that adds **Send with Fly** to the Windows 11 context menu for files and folders. `build.ps1` builds it with `packaging/windows-shell/build.ps1` and packs it with the app. Explorer must be restarted after installing the package before the command appears.

## GitHub Actions updates

The Release workflow reuses the Windows build for stable X.Y.Z releases. It uploads the unsigned MSIX as a separate Actions artifact. The public release job downloads only `fly-*` artifacts, so the Store upload stays out of GitHub Releases, R2 and the website. Actions artifacts are accessible to people with repository read access. No Microsoft credentials are needed to build.

1. Increase the version for each Store update. For example, Fly 0.1.5 maps to MSIX 1.1.5.0. Keep the same Partner Center identity.
2. Use the existing Release workflow. For a build-only test, use **Run workflow** with **publish** unchecked. Pushing to main or pushing a release tag still triggers public publishing under the existing workflow rules.
3. From the run summary, download `microsoft-store-v0.1.5` (substitute the release tag) and extract the ZIP. A prerelease such as 0.1.5-beta.1 skips MSIX packaging.
4. In **Fly for Windows** in Partner Center, start an update, upload the extracted MSIX under **Packages**, review the release notes and submit for certification. Store submission remains manual.

## Store submission

In the reserved **Fly for Windows** product, create a submission and upload the .msix under Packages. Microsoft signs the package after certification. Keep this unsigned build off the public download site.

### Suggested runFullTrust explanation

Fly for Windows is a Tauri desktop application. Its Win32 executable uses WebView2 for the interface and a native Rust process to read files and folders selected by the sender, connect to the receiver, and save files in the destination chosen by the receiver. It runs as the current user and does not require administrator privileges.

### Suggested testing notes

Use two Windows PCs with Microsoft Edge WebView2 Runtime installed. No account is required. In Send on the first PC, choose a small test file. Copy the code and keep Fly open. On the second PC, open Receive, paste the code, choose a save folder and click Start receiving. Confirm that Saved appears and the downloaded contents match. Use a fresh code for each test.

### Before public release

- Test the packaged app on a clean PC via a private Store flight or a locally signed test copy. Check cold and warm launches from a real Fly share link, folder transfers, pause and resume, and uninstall. Verify behavior when an older NSIS installation also handles fly://.
- Restart Explorer after installing the test package, then confirm **Send with Fly** appears for a file and a folder in the Windows 11 context menu and opens Fly with that item selected for sharing.
- Verify that the privacy page at https://getfly.space/privacy is live and current. Prepare the Store screenshots, support contact, age rating, availability and pricing.
- Keep the Store name consistent across the listing and manifest. Validate the package in Partner Center and resolve any certification issues before publishing.

[Microsoft package requirements](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/package-version-numbering) · [Store readiness checklist](https://learn.microsoft.com/en-us/windows/apps/publish/store-readiness-checklist)
