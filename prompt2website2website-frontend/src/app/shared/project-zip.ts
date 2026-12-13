import JSZip from 'jszip';

export interface ProjectZipEntry {
  path: unknown;
  content: unknown;
}

export async function createProjectZip(entries: readonly ProjectZipEntry[]): Promise<Blob> {
  if (!entries.length) {
    throw new Error('This project has no generated content to include in a ZIP.');
  }

  const zip = new JSZip();
  for (const { path, content } of entries) {
    if (typeof path !== 'string' || !path.trim()) {
      throw new Error('A generated ZIP file is missing a valid path.');
    }

    if (typeof content === 'string') {
      zip.file(path, content);
    } else if (typeof Blob !== 'undefined' && content instanceof Blob) {
      zip.file(path, content);
    } else if (content instanceof ArrayBuffer) {
      zip.file(path, content);
    } else if (content instanceof Uint8Array) {
      zip.file(path, content);
    } else {
      throw new Error(`Generated content for "${path}" is missing or has an unsupported type.`);
    }
  }

  return zip.generateAsync({ type: 'blob' });
}

export function databaseSchemaText(value: unknown, path: string): string {
  if (typeof value === 'string') {
    return value;
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const prototype = Object.getPrototypeOf(value);
    if (prototype === Object.prototype || prototype === null) {
      const serialized = JSON.stringify(value, null, 2);
      if (typeof serialized === 'string') {
        return serialized;
      }
    }
  }

  throw new Error(`Generated content for "${path}" is missing or has an unsupported type.`);
}
