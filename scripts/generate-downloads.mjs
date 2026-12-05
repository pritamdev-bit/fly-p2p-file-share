#!/usr/bin/env node
// Build website/downloads.json from the installers collected by the release
// workflow. Dependency-free: Node 22+.

import { createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  if (index === -1) return fallback;
  return args[index + 1] ?? fallback;
};

const version = arg("version", "");
const baseUrl = arg("base-url", "").replace(/\/+$/, "");
const artifactsDir = resolve(arg("artifacts", "artifacts"));
const out = resolve(arg("out", "website/downloads.json"));
const released = arg("released", new Date().toISOString().slice(0, 10));

if (!version) {
  console.error("generate-downloads: --version is required");
  process.exit(1);
}
if (!baseUrl) {
  console.error("generate-downloads: --base-url is required");
  process.exit(1);
}
if (!existsSync(artifactsDir)) {
  console.error(`generate-downloads: no artifacts directory at ${artifactsDir}`);
  process.exit(1);
}

const files = readdirSync(artifactsDir).filter((file) =>
  statSync(join(artifactsDir, file)).isFile(),
);

const pick = (extension, preferred = "") => {
  const matches = files.filter((file) =>
    file.toLowerCase().endsWith(extension.toLowerCase()),
  );
  return (
    matches.find((file) => file.toLowerCase().includes(preferred)) ||
    matches[0] ||
    null
  );
};

const entry = (file, label, fallbackFile) => {
  if (!file) {
    return {
      label,
      file: fallbackFile,
      url: "",
      size: "Build pending",
      sha256: "",
      available: false,
    };
  }

  const path = join(artifactsDir, file);
  const bytes = statSync(path).size;
  const sha256 = createHash("sha256").update(readFileSync(path)).digest("hex");

  return {
    label,
    file,
    url: `${baseUrl}/releases/v${version}/${encodeURIComponent(file)}?v=${sha256.slice(0, 8)}`,
    size: `${(bytes / 1024 / 1024).toFixed(2)} MiB`,
    sha256,
    available: true,
  };
};

const windowsInstaller = entry(
  pick(".exe", "setup"),
  "Download .exe",
  `fly_${version}_x64-setup.exe`,
);
const windowsMsi = entry(
  pick(".msi"),
  "Download .msi",
  `fly_${version}_x64_en-US.msi`,
);
const macDmg = entry(
  pick(".dmg", "universal"),
  "Download .dmg",
  `fly_${version}_universal.dmg`,
);
const linuxAppImage = entry(
  pick(".AppImage", "amd64"),
  "Download .AppImage",
  `fly_${version}_amd64.AppImage`,
);
const linuxDeb = entry(
  pick(".deb", "amd64"),
  "Download .deb",
  `fly_${version}_amd64.deb`,
);
const linuxRpm = entry(
  pick(".rpm", "x86_64"),
  "Download .rpm",
  `fly-${version}-1.x86_64.rpm`,
);
const aur = {
  label: "AUR package",
  file: "PKGBUILD",
  url: "https://github.com/pritamdev-bit/fly-p2p-file-share/tree/main/packaging/aur/fly-bin",
  size: "Source",
  sha256: "",
  available: true,
};

const manifest = {
  version,
  released,
  platforms: {
    windows: {
      label: "Windows",
      channel: "beta",
      arch: "Windows x64",
      requirements: "Windows 10/11 · WebView2 required",
      meta: `Windows 10/11 · ${windowsInstaller.size} · Beta`,
      primary: "installer",
      downloads: {
        installer: windowsInstaller,
        msi: windowsMsi,
      },
    },
    macos: {
      label: "macOS",
      channel: "alpha",
      arch: "Universal",
      requirements: "macOS 11+ · Apple Silicon and Intel",
      meta: `macOS 11+ · ${macDmg.size} · Alpha`,
      primary: "dmg",
      downloads: {
        dmg: macDmg,
      },
    },
    linux: {
      label: "Linux",
      channel: "beta",
      arch: "Linux x64",
      requirements: "AppImage, .deb, or .rpm · x64",
      meta: `Linux x64 · ${linuxAppImage.size} · Beta`,
      primary: "appimage",
      downloads: {
        appimage: linuxAppImage,
        deb: linuxDeb,
        rpm: linuxRpm,
        aur,
      },
    },
  },
};

writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);

const found = [
  windowsInstaller,
  windowsMsi,
  macDmg,
  linuxAppImage,
  linuxDeb,
  linuxRpm,
]
  .filter((item) => item.available)
  .map((item) => `${item.file} (${item.size})`);

console.log(`Wrote ${out}`);
console.log(found.length ? `Artifacts: ${found.join(", ")}` : "No artifacts found");
