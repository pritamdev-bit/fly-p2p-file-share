# getfly.space

Static marketing site for fly: homepage, download page, privacy page, and the
`/r` share-link bridge.

## Pages

| Path | File | Purpose |
|---|---|---|
| `/` | `index.html` | Homepage: hero, how it works, features, demo, security, download CTA |
| `/download` | `download.html` | OS-aware downloads, requirements, checksums, update policy |
| `/privacy` | `privacy.html` | What the relay and discovery see, ticket handling, local data |
| `/r` | `share.html` | Share-link bridge: reads the ticket from the URL fragment and opens `fly://receive` |

`_redirects` handles `/download`, `/privacy`, and `/r`. `_headers` sets the
`version.json` CORS header and long-lived asset caching. `vercel.json` remains
only as a Vercel fallback.

## Deploy on Cloudflare Workers (static assets)

`getfly.space` is on Cloudflare nameservers. The site is a Worker with static
assets, connected to GitHub. Every push to `main` redeploys it, including the
release workflow's manifest commit.

`wrangler.toml` at the repo root:

```toml
name = "getfly-space"
compatibility_date = "2026-12-05"

[assets]
directory = "./website"
```

1. In Cloudflare, open **Workers & Pages → Create application → From Git repository**.
2. Select the repository.
3. Project name: `getfly-space`; it must match `name` in `wrangler.toml`.
4. Build command: leave empty.
5. Deploy command: `npx wrangler deploy`.
6. Preview command: `npx wrangler preview`, or turn off preview builds.
7. Path: `/`.
8. Create the API token when prompted, then deploy.
9. Open the Worker → **Settings → Domains & Routes → Add custom domain** and add
   `getfly.space` and `www.getfly.space`.
10. Connect the R2 bucket to `downloads.getfly.space` in the bucket's
    **Settings → Public access → Custom Domains**.

Workers static assets support `_headers` and `_redirects` natively. The
`.assetsignore` file keeps `README.md` and `vercel.json` out of the public
assets.

The site is plain HTML/CSS/JS; there is no build step.

### Vercel (alternative)

1. Import the repository in Vercel.
2. Set **Root Directory** to `website`.
3. Framework preset: **Other**. No build command. Output directory: `.`.
4. Add `getfly.space` (and `www.getfly.space` if wanted) as a domain.
5. Point the domain's DNS at Vercel.

If you keep Vercel, the Cloudflare zone still needs the Vercel DNS records
(A/CNAME) for `getfly.space` and `www`.

## Downloads

`downloads.json` is the single source for every download button. The site
detects the visitor's OS and shows that build first; the other platforms stay
one click away. The schema is:

```json
{
  "version": "0.1.0",
  "released": "2026-12-02",
  "platforms": {
    "windows": {
      "label": "Windows",
      "channel": "beta",
      "arch": "Windows x64",
      "requirements": "Windows 10/11 · WebView2 required",
      "meta": "Windows 10/11 · 4.52 MiB · Beta",
      "primary": "installer",
      "downloads": {
        "installer": {
          "label": "Download .exe",
          "file": "fly_0.1.0_x64-setup.exe",
          "url": "https://downloads.getfly.space/releases/v0.1.0/fly_0.1.0_x64-setup.exe",
          "size": "4.52 MiB",
          "sha256": "…",
          "available": true
        }
      }
    }
  }
}
```

`primary` names the artifact used by the header, hero, and card buttons. A
download with `"available": false` (or an empty `url`) renders as a disabled
button, so a platform can be listed before its first build exists.

### Release channels

- Windows: beta
- Linux: beta (AppImage needs `chmod +x`; `.deb` for Debian/Ubuntu; `.rpm` for Fedora/openSUSE; pacman package for Arch)
- macOS: alpha (unsigned; Gatekeeper warns on first launch)

All three launch together. The website labels the channels; the app itself is
the same networking core on every platform.

### Linux packages

- **AppImage:** portable, needs `chmod +x` before running.
- **`.deb`:** Debian and Ubuntu.
- **`.rpm`:** Fedora and openSUSE.
- **pacman package:** Arch Linux. The release workflow builds
  `fly-bin-<version>-1-x86_64.pkg.tar.zst` from the AppImage and publishes a
  pacman repo at `https://downloads.getfly.space/arch/x86_64`.
- **Open / reveal:** use the system opener. The pacman package depends on
  `xdg-utils`; AppImage users on minimal installs should install it too.

### Arch Linux

Install the downloaded package directly:

```bash
sudo pacman -U ./fly-bin-0.1.0-1-x86_64.pkg.tar.zst
```

Or add the fly repo to `/etc/pacman.conf`:

```ini
[fly]
SigLevel = Optional TrustAll
Server = https://downloads.getfly.space/arch/x86_64
```

Then install and update it with pacman:

```bash
sudo pacman -Syu fly-bin
```

The repo database is regenerated on each release. AUR registration is currently
closed; `packaging/aur/fly-bin` is kept for when it reopens.

### Hosting

Installers live in a public Cloudflare R2 bucket behind
`downloads.getfly.space`. The release workflow uploads to:

```
releases/v<version>/<artifact>
arch/x86_64/<pacman package and repo database>
```

GitHub Releases are kept as a mirror. The website never proxies the binaries;
the download buttons point straight at R2.

### Analytics

The site uses Umami Cloud with website ID
`a78f3a21-9f5a-4d08-80e6-95a05623fc67`. It is cookie-less and privacy-first.
Download buttons emit a `download` event with `os`, `artifact`, and `version`
properties, so the Events page can break downloads down by platform and build.

`share.html` intentionally has no analytics: its URL fragment carries a ticket
and must never be sent to a third party.

### Download counting

`worker/index.js` is a first-party redirect at `/download/file`. It records one
data point in the `fly_downloads` Analytics Engine dataset and redirects to the
immutable R2 object. The website buttons use this route; `downloads.json` keeps
the direct R2 URLs for checksums and mirrors.

The dataset schema is:

| Field | Value |
|---|---|
| `index1` | OS (`windows`, `macos`, `linux`) |
| `blob1` | artifact (`installer`, `msi`, `dmg`, `appimage`, `deb`, `rpm`, `arch`) |
| `blob2` | version |
| `blob3` | country |
| `blob4` | referer |
| `double1` | 1 |

Example query:

```sql
SELECT
  index1 AS os,
  blob1 AS artifact,
  blob2 AS version,
  sum(_sample_interval) AS downloads
FROM fly_downloads
WHERE timestamp > now() - INTERVAL '7' DAY
GROUP BY os, artifact, version
ORDER BY downloads DESC
```

### Publishing a release

The workflow is `.github/workflows/release.yml`. It builds on Windows, Ubuntu
22.04, and macOS (universal), builds the Arch pacman package in an Arch
container, uploads the artifacts and pacman repo to R2, creates a GitHub
release, regenerates `downloads.json` and `version.json`, and commits the
manifest to `main`.

Trigger it by pushing a tag:

```bash
git tag v0.1.0
git push origin v0.1.0
```

Or run **Release** from the Actions tab with a version and `publish` enabled.
The version in the tag must be the version you want in the installers; the
workflow writes it into `package.json`, `tauri.conf.json`, and `Cargo.toml`
before building.

### Supply chain

The release workflow also:

- runs `cargo audit` against the committed `Cargo.lock`;
- checks `cargo metadata --locked` before the version bump;
- generates a CycloneDX SBOM (`fly-sbom.cdx.json`);
- signs every artifact with Sigstore keyless signing and attaches `.bundle` files.

Verify an installer:

```bash
cosign verify-blob \
  --bundle fly_0.1.0_x64-setup.exe.bundle \
  --certificate-identity-regexp 'https://github.com/pritamdev-bit/fly-p2p-file-share/.github/workflows/release.yml@.*' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  fly_0.1.0_x64-setup.exe
```

The SBOM is a CycloneDX JSON file; inspect it with `syft` or any CycloneDX
viewer. The website ignores the `.bundle` and SBOM files; they are release-only
metadata.

### Repository setup

Add these repository secrets:

| Secret | Value |
|---|---|
| `R2_ACCESS_KEY_ID` | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
| `R2_BUCKET` | Bucket name, for example `fly-downloads` |
| `CLOUDFLARE_API_TOKEN` | API token with Workers Scripts:Edit (for the deploy workflow) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `CLOUDFLARE_DEPLOY_HOOK` | Deploy hook URL for the Workers project (optional) |

The `Deploy website` workflow runs on every `website/**` change. The release
workflow also dispatches it after committing the manifest, because GitHub does
not trigger workflows from `GITHUB_TOKEN` pushes. It deploys with
`wrangler deploy` using `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, so
it does not depend on Workers Builds Git integration. If those secrets are
missing, the workflow skips instead of failing.

`CLOUDFLARE_DEPLOY_HOOK` is an optional fallback used by the release workflow.
Create a deploy hook in the Worker project and add it as this secret; the
release workflow calls it after committing the manifest.

Add this repository variable:

| Variable | Value |
|---|---|
| `R2_PUBLIC_BASE_URL` | Public bucket URL, for example `https://downloads.getfly.space` |

The R2 bucket needs a public custom domain. The workflow uses the S3-compatible
API; no CORS is needed because the site links to the files directly.

### Manual fallback

If the workflow cannot commit to `main` (branch protection), download the
`downloads.json` artifact from the run and commit it yourself. The manifest is
the only file the site needs.

## Share links

The app builds share links as `https://getfly.space/r#<ticket>`. The ticket
stays in the URL fragment, so it never reaches the server. `share.html` reads
it, shows the ticket, and opens `fly://receive?ticket=<ticket>`.

The old `fly.pritam.codes/r` bridge can stay online for links already sent.
Update its `DOWNLOAD_URL` to `https://getfly.space/download` and redirect its
root to `https://getfly.space`.

## App constant

`p2p-share/src/api.ts`:

```ts
export const SHARE_LINK_BASE = "https://getfly.space/r";
```

Rebuild the app after changing it so new QR codes and copied links use the new
domain.

## Local preview

```bash
npx serve website
```

Clean URLs (`/download`, `/privacy`, `/r`) are handled by Vercel. For a local
preview without Vercel, use the `.html` paths (`/download.html`, `/share.html`).
Add `?os=macos` or `?os=linux` to preview the OS-specific download card.
