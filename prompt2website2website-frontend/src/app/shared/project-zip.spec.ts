import JSZip from 'jszip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProjectZip, databaseSchemaText } from './project-zip';

describe('project ZIP helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates an archive with valid string content and preserves its path', async () => {
    const blob = await createProjectZip([
      { path: 'backend/src/server.js', content: 'console.log("ready");' },
    ]);
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());

    expect(await zip.file('backend/src/server.js')?.async('string'))
      .toBe('console.log("ready");');
  });

  it.each([null, undefined, { generated: true }, 42])(
    'rejects missing or unsupported file content: %s',
    async (content) => {
      await expect(createProjectZip([
        { path: 'database/schema.txt', content },
      ])).rejects.toThrow('missing or has an unsupported type');
    },
  );

  it('serializes a structured database schema as JSON text', () => {
    expect(databaseSchemaText({ collections: { users: { indexes: ['email'] } } }, 'database/schema.txt'))
      .toBe('{\n  "collections": {\n    "users": {\n      "indexes": [\n        "email"\n      ]\n    }\n  }\n}');
  });

  it('reports ZIP-generation failures to its caller', async () => {
    vi.spyOn(JSZip.prototype, 'generateAsync')
      .mockRejectedValue(new Error('compression failed'));

    await expect(createProjectZip([
      { path: 'src/main.ts', content: 'export const ready = true;' },
    ])).rejects.toThrow('compression failed');
  });
});
