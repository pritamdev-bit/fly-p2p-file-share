# getfly.space

Static marketing site for fly: homepage, download page, privacy page, and the
`/r` share-link bridge.

## Pages

| Path | File | Purpose |
|---|---|---|
| `/` | `index.html` | Homepage: hero, how it works, features, showcase, FAQ, download CTA |
| `/download` | `download.html` | Windows installers, requirements, checksums, update policy |
| `/privacy` | `privacy.html` | What the relay and discovery see, ticket handling, local data |
| `/r` | `share.html` | Share-link bridge: reads the ticket from the URL fragment and opens `fly://receive` |

`vercel.json` enables clean URLs and rewrites `/r` to `/share.html`.

## Deploy on Vercel

1. Import the repository in Vercel.
2. Set **Root Directory** to `website`.
3. Framework preset: **Other**. No build command. Output directory: `.`.
4. Add `getfly.space` (and `www.getfly.space` if wanted) as a domain.
5. Point the domain's DNS at Vercel.

The site is plain HTML/CSS/JS; there is no build step.

## Downloads

`downloads.json` is the single source for the download page. It currently points
at GitHub Releases:

```json
{
  "version": "0.1.0",
  "windows": {
    "installer": { "url": "...", "size": "4.52 MiB", "sha256": "..." },
    "msi": { "url": "...", "size": "6.38 MiB", "sha256": "..." }
  }
}
```

To publish a new build:

1. Create a GitHub release tagged `v<version>`.
2. Upload the NSIS `.exe` and the `.msi` from
   `p2p-share/src-tauri/target/release/bundle/`.
3. Update `downloads.json` with the new URLs, sizes, and SHA-256 hashes.
4. Update `version.json` (the app's update check reads it).

If you prefer to host the installers on the site itself, put them in
`website/downloads/` and change the URLs in `downloads.json` to
`/downloads/<file>`. Keep the checksums in sync.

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

## Credits

Sky photographs from Unsplash via picsum.photos:

- `assets/sky-1.jpg` · Brian Gonzalez
- `assets/sky-2.jpg` · lee Scott

The credit line is in the footer.
