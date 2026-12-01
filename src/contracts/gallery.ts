export type MediaId = string & { readonly __brand: 'MediaId' };

export type MemoryMediaItem =
  | {
      type: 'photo';
      id: MediaId;
      src: string;
      alt: string;
      caption?: string;
      takenAt?: string;
    }
  | {
      type: 'milestone';
      id: MediaId;
      title: string;
      dateLabel: string;
      src?: string;
      note?: string;
    };

export interface GalleryManifest {
  version: 1;
  title: string;
  items: readonly MemoryMediaItem[];
}

export type ViewMode =
  | { kind: 'gallery'; activeIndex: number }
  | { kind: 'lightbox'; itemId: MediaId; returnToIndex: number }
  | { kind: 'error'; code: 'ASSET_LOAD_FAILED' | 'INVALID_STATE'; message: string };

export interface InterfaceError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function createMediaId(rawId: string): MediaId | null {
  const trimmed = rawId.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed as MediaId;
}

export function isValidMediaItem(value: unknown): value is MemoryMediaItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const id = typeof candidate.id === 'string' ? createMediaId(candidate.id) : null;
  if (!id) {
    return false;
  }

  if (candidate.type === 'photo') {
    return (
      typeof candidate.src === 'string' &&
      candidate.src.trim().length > 0 &&
      typeof candidate.alt === 'string' &&
      candidate.alt.trim().length > 0
    );
  }

  if (candidate.type === 'milestone') {
    return (
      typeof candidate.title === 'string' &&
      candidate.title.trim().length > 0 &&
      typeof candidate.dateLabel === 'string' &&
      candidate.dateLabel.trim().length > 0
    );
  }

  return false;
}

export function parseGalleryManifest(raw: unknown):
  | { ok: true; manifest: GalleryManifest }
  | { ok: false; error: InterfaceError } {
  if (typeof raw !== 'object' || raw === null) {
    return {
      ok: false,
      error: {
        error: {
          code: 'INVALID_MANIFEST',
          message: 'Manifest must be an object.',
        },
      },
    };
  }

  const record = raw as Record<string, unknown>;
  if (record.version !== 1 || typeof record.title !== 'string' || !Array.isArray(record.items)) {
    return {
      ok: false,
      error: {
        error: {
          code: 'INVALID_MANIFEST',
          message: 'Manifest requires version 1, string title, and items array.',
        },
      },
    };
  }

  const validItems: MemoryMediaItem[] = [];
  for (const item of record.items) {
    if (isValidMediaItem(item)) {
      validItems.push(item);
    }
  }

  return {
    ok: true,
    manifest: {
      version: 1,
      title: record.title,
      items: validItems,
    },
  };
}
