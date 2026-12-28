import Constants from 'expo-constants';

const GITHUB_LATEST_RELEASE_URL =
  'https://api.github.com/repos/iamvkr047/yomusic/releases/latest';

export interface UpdateInfo {
  isUpdateAvailable: boolean;
  currentVersion: string;
  latestVersion: string;
  changelog: string;
  downloadUrl: string;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  body?: string;
  html_url?: string;
  assets?: {
    browser_download_url?: string;
  }[];
}

function parseVersion(version: string): number[] {
  return version
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map((part) => {
      const numeric = Number.parseInt(part, 10);
      return Number.isNaN(numeric) ? 0 : numeric;
    });
}

export function isVersionNewer(latest: string, current: string): boolean {
  const latestParts = parseVersion(latest);
  const currentParts = parseVersion(current);
  const length = Math.max(latestParts.length, currentParts.length);

  for (let i = 0; i < length; i++) {
    const l = latestParts[i] ?? 0;
    const c = currentParts[i] ?? 0;
    if (l > c) return true;
    if (l < c) return false;
  }

  return false;
}

export async function checkForAppUpdate(): Promise<UpdateInfo> {
  const currentVersion = Constants.expoConfig?.version ?? '1.0.0';

  const response = await fetch(GITHUB_LATEST_RELEASE_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to check for updates (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as GitHubReleaseResponse;
  const rawTag = data.tag_name ?? '';
  const latestVersion = rawTag.trim().replace(/^v/i, '') || currentVersion;
  const isUpdateAvailable = isVersionNewer(latestVersion, currentVersion);
  const downloadUrl =
    data.assets?.[0]?.browser_download_url ||
    data.html_url ||
    'https://github.com/iamvkr047/yomusic/releases/latest';

  return {
    isUpdateAvailable,
    currentVersion,
    latestVersion,
    changelog: data.body?.trim() || 'No changelog provided for this release.',
    downloadUrl,
  };
}
