# fly-bin (AUR)

This package installs the fly AppImage, a `fly` command, a desktop entry, and
the app icon. It depends on `fuse2`; users who do not have FUSE can still run
the AppImage with `--appimage-extract-and-run`.

## Publish to the AUR

1. Create an AUR account and add an SSH key.
2. Clone the package repository:

   ```bash
   git clone ssh://aur@aur.archlinux.org/fly-bin.git
   ```

3. Copy `PKGBUILD`, `.SRCINFO`, `fly.desktop`, and `fly.png` into the clone.
4. Regenerate `.SRCINFO` on Arch (the checked-in copy is already current):

   ```bash
   makepkg --printsrcinfo > .SRCINFO
   ```

5. Commit and push:

   ```bash
   git add PKGBUILD .SRCINFO fly.desktop fly.png
   git commit -m "Initial upload"
   git push
   ```

## Each release

1. Update `pkgver` in `PKGBUILD`.
2. Replace the AppImage `sha256sums` with the hash from
   `website/downloads.json`.
3. Regenerate `.SRCINFO`.
4. Commit and push.

The AppImage URL is:

```text
https://downloads.getfly.space/releases/v$pkgver/fly_${pkgver}_amd64.AppImage
```
