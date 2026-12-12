"use client";

import { useEffect, useState } from "react";

const REPO = "sumitttt4/betterwispr-win";

export interface ReleaseInfo {
  version: string;
  exeName: string;
  exeUrl: string;
  msiUrl: string;
  tagUrl: string;
}

/** Used until GitHub answers (and if it can't be reached). */
export const FALLBACK_RELEASE: ReleaseInfo = {
  version: "0.2.2",
  exeName: "BetterWispr_0.2.2_x64-setup.exe",
  exeUrl: `https://github.com/${REPO}/releases/download/v0.2.2/BetterWispr_0.2.2_x64-setup.exe`,
  msiUrl: `https://github.com/${REPO}/releases/download/v0.2.2/BetterWispr_0.2.2_x64_en-US.msi`,
  tagUrl: `https://github.com/${REPO}/releases/tag/v0.2.2`,
};

type Asset = { name: string; browser_download_url: string };
let cached: Promise<ReleaseInfo> | null = null;

/** Latest published release from GitHub, so download buttons never go stale after a new release. */
export function fetchLatestRelease(): Promise<ReleaseInfo> {
  cached ??= fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json" },
  })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j: { tag_name: string; html_url: string; assets: Asset[] }) => {
      const exe = j.assets.find((a) => /-setup\.exe$/i.test(a.name));
      const msi = j.assets.find((a) => /\.msi$/i.test(a.name));
      if (!exe) return FALLBACK_RELEASE;
      return {
        version: j.tag_name.replace(/^v/, ""),
        exeName: exe.name,
        exeUrl: exe.browser_download_url,
        msiUrl: msi?.browser_download_url ?? j.html_url,
        tagUrl: j.html_url,
      };
    })
    .catch(() => FALLBACK_RELEASE);
  return cached;
}

export function useLatestRelease(): ReleaseInfo {
  const [release, setRelease] = useState(FALLBACK_RELEASE);
  useEffect(() => {
    let alive = true;
    fetchLatestRelease().then((r) => alive && setRelease(r));
    return () => {
      alive = false;
    };
  }, []);
  return release;
}
