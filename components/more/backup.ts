import * as DocumentPicker from 'expo-document-picker';
import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';
import { z } from 'zod';

import type { PlaylistType, VideoType } from '@/api/types_api';

const videoSchema = z.object({
  videoId: z.string().min(1),
  title: z.string(),
  duration: z.number(),
  channel: z.string(),
});

const playlistSchema = z.object({
  playlistId: z.string().min(1),
  thumbnail: z.string(),
  title: z.string(),
  channel: z.string(),
  isCustomChannel: z.boolean(),
  videoItems: z.object({
    items: z.array(videoSchema),
    nextPage: z.string(),
  }),
  total: z.number().optional(),
});

export const backupDataSchema = z.object({
  playlists: z.array(playlistSchema),
  favourites: z.array(videoSchema),
});

export type BackupData = z.infer<typeof backupDataSchema>;

export type ExportBackupResult =
  | { status: 'exported'; fileName: string; uri: string }
  | { status: 'canceled' }
  | { status: 'error'; error: string };

export type ImportBackupResult =
  | { status: 'success'; fileName: string; data: BackupData }
  | { status: 'canceled' }
  | { status: 'error'; error: string };

export function formatBackupFileName(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  return `yo_music_backup_${day}${month}${year}`;
}

function normalizeLegacyBackup(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return raw;
  }

  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.playlists)) {
    return raw;
  }

  const normalizedPlaylists = record.playlists.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return item;
    }

    const p = item as Record<string, unknown>;
    const isLegacyVideoArray = Array.isArray(p.videoItems);
    const hasLegacyFlag =
      p.isCustomChannel === undefined &&
      typeof p.isCustomPlaylist === 'boolean';

    if (!isLegacyVideoArray && !hasLegacyFlag) {
      return item;
    }

    return {
      ...p,
      channel: typeof p.channel === 'string' ? p.channel : '',
      isCustomChannel:
        typeof p.isCustomChannel === 'boolean'
          ? p.isCustomChannel
          : p.isCustomPlaylist,
      videoItems: isLegacyVideoArray
        ? {
            items: p.videoItems,
            nextPage: typeof p.nextPage === 'string' ? p.nextPage : '',
          }
        : p.videoItems,
    };
  });

  return {
    ...record,
    playlists: normalizedPlaylists,
  };
}

export function parseBackupText(
  rawText: string,
): { ok: true; data: BackupData } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Selected file is not valid JSON.',
    };
  }

  const normalized = normalizeLegacyBackup(parsed);
  const result = backupDataSchema.safeParse(normalized);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue?.path.join('.');
    const message = firstIssue?.message ?? 'Invalid backup structure.';
    return {
      ok: false,
      error: path
        ? `Invalid backup format at "${path}": ${message}`
        : `Invalid backup format: ${message}`,
    };
  }

  return { ok: true, data: result.data };
}

export async function exportBackupFile(
  playlists: PlaylistType[],
  favorites: VideoType[],
): Promise<ExportBackupResult> {
  if (Platform.OS !== 'android') {
    return {
      status: 'error',
      error: 'Export is currently supported on Android only.',
    };
  }

  try {
    const pickedDir = await Directory.pickDirectoryAsync();
    if (!pickedDir) {
      return { status: 'canceled' };
    }

    const fileName = formatBackupFileName();
    const payload: BackupData = {
      playlists,
      favourites: favorites,
    };

    const targetFile = pickedDir.createFile(fileName, 'application/json');
    targetFile.write(JSON.stringify(payload, null, 2));

    return {
      status: 'exported',
      fileName,
      uri: targetFile.uri,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Could not export backup file.';
    if (message.toLowerCase().includes('cancel')) {
      return { status: 'canceled' };
    }
    return { status: 'error', error: message };
  }
}

export async function importBackupFile(): Promise<ImportBackupResult> {
  if (Platform.OS !== 'android') {
    return {
      status: 'error',
      error: 'Import is currently supported on Android only.',
    };
  }

  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain'],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets?.length) {
      return { status: 'canceled' };
    }

    const asset = result.assets[0];
    const file = new File(asset.uri);
    const content = await file.text();
    const validation = parseBackupText(content);

    if (!validation.ok) {
      return {
        status: 'error',
        error: validation.error,
      };
    }

    return {
      status: 'success',
      fileName: asset.name,
      data: validation.data,
    };
  } catch (err) {
    return {
      status: 'error',
      error:
        err instanceof Error ? err.message : 'Could not read selected file.',
    };
  }
}
