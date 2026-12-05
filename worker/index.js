// First-party download redirect. The file still comes from R2; this Worker
// only records the click and sends the browser to the immutable object.
//
// Keeping the counter on getfly.space means ad blockers do not drop it, and
// the Analytics Engine dataset can answer downloads by OS, artifact, version,
// country, and referrer.

const R2_BASE = "https://downloads.getfly.space/releases";
const VERSION_RE = /^\d+\.\d+\.\d+([.-][0-9A-Za-z.-]+)?$/;

const ARTIFACTS = {
  windows: {
    installer: (version) => `fly_${version}_x64-setup.exe`,
    msi: (version) => `fly_${version}_x64_en-US.msi`,
  },
  macos: {
    dmg: (version) => `fly_${version}_universal.dmg`,
  },
  linux: {
    appimage: (version) => `fly_${version}_amd64.AppImage`,
    deb: (version) => `fly_${version}_amd64.deb`,
    rpm: (version) => `fly-${version}-1.x86_64.rpm`,
    arch: (version) => `fly-bin-${version}-1-x86_64.pkg.tar.zst`,
  },
};

function resolveTarget(url) {
  const os = url.searchParams.get("os") || "";
  const artifact = url.searchParams.get("artifact") || "";
  const version = url.searchParams.get("version") || "";
  if (!VERSION_RE.test(version)) return null;
  const group = ARTIFACTS[os];
  if (!group || !group[artifact]) return null;
  return {
    os,
    artifact,
    version,
    file: group[artifact](version),
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/download/file") {
      const target = resolveTarget(url);
      if (!target) {
        return Response.redirect(new URL("/download", url).toString(), 302);
      }

      try {
        env.DOWNLOADS.writeDataPoint({
          indexes: [target.os],
          blobs: [
            target.artifact,
            target.version,
            request.cf?.country || "",
            request.headers.get("referer") || "",
          ],
          doubles: [1],
        });
      } catch {
        // A download must never fail because analytics did.
      }

      const location = `${R2_BASE}/v${target.version}/${encodeURIComponent(target.file)}`;
      return new Response(null, {
        status: 302,
        headers: {
          Location: location,
          "Cache-Control": "no-store",
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
