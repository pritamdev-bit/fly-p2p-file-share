import { getVersion } from "@tauri-apps/api/app";

export interface UpdateInfo {
  version: string;
  url: string;
}

/** Compare dotted numeric versions. Pre-release tags are not used by fly. */
export function isNewerVersion(latest: string, current: string): boolean {
  const parse = (value: string) =>
    value
      .replace(/^v/, "")
      .split(".")
      .map((part) => Number.parseInt(part, 10) || 0);
  const a = parse(latest);
  const b = parse(current);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const next = a[i] ?? 0;
    const currentPart = b[i] ?? 0;
    if (next !== currentPart) return next > currentPart;
  }
  return false;
}

/**
 * Read the public version manifest. Any failure (offline, blocked, bad
 * JSON) is silent: an update check must never interrupt a transfer.
 */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  try {
    const current = await getVersion();
    const response = await fetch("https://getfly.space/version.json", {
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      version?: string;
      url?: string;
    };
    if (!data.version || !isNewerVersion(data.version, current)) return null;
    return {
      version: data.version,
      url: data.url || "https://getfly.space/download",
    };
  } catch {
    return null;
  }
}
