import { spawn } from 'node:child_process';
import { existsSync, readdirSync, watch, type FSWatcher } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { catalogPath } from '#db/connection.server.ts';

const bundleName = /^(\d+)-(\d+)\.tar\.zst$/;

export type FollowOptions = {
  bundles: string;
};

/** Highest `to` among finished `bundles/<from>-<to>.tar.zst` files. A `.partial` does not count. */
export function bundleEpoch(dir: string): number {
  if (!existsSync(dir)) return 0;
  let latest = 0;
  for (const name of readdirSync(dir)) {
    const range = bundleRange(name);
    if (range && range.to > latest) latest = range.to;
  }
  return latest;
}

/**
 * Import finished bundle files that start at the stored epoch. When several
 * do, the greatest `to` is the one applied, then the scan repeats.
 */
/** Imports in a child process so decompression and the write do not block the server. */
export async function catchUp(options: FollowOptions): Promise<void> {
  for (;;) {
    const have = storedEpoch();
    const file = nextBundle(options.bundles, have);
    if (!file) {
      const seen = bundleEpoch(options.bundles);
      if (seen > have) console.error(`catalog follow: bundles reach ${seen} and none start at ${have}`);
      return;
    }
    const result = await runImport(file);
    if (result.to <= have) return;
  }
}

/** Watch `bundles/` and catch up when a finished bundle appears. Also catches up once at start. */
export function followCatalog(options: FollowOptions): { close(): void } {
  let closed = false;
  let running = false;
  let again = false;
  let current: FSWatcher | undefined;
  let parent: FSWatcher | undefined;

  const run = () => {
    if (closed) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    again = false;
    void catchUp(options).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`catalog follow: ${message}`);
    }).finally(() => {
      running = false;
      if (again && !closed) run();
    });
  };

  const arm = () => {
    if (closed) return;
    current?.close();
    current = undefined;
    if (existsSync(options.bundles)) {
      parent?.close();
      parent = undefined;
      current = watch(options.bundles, run);
      current.on('error', () => {
        current?.close();
        current = undefined;
        arm();
      });
      run();
      return;
    }
    const parentDir = dirname(options.bundles);
    if (!existsSync(parentDir)) {
      console.error(`catalog follow: missing ${options.bundles}`);
      return;
    }
    parent?.close();
    parent = watch(parentDir, () => {
      if (existsSync(options.bundles)) arm();
    });
  };

  arm();
  return {
    close() {
      closed = true;
      current?.close();
      parent?.close();
    },
  };
}

const importMain = fileURLToPath(new URL('./import-main.server.ts', import.meta.url));
const appRoot = fileURLToPath(new URL('../..', import.meta.url));

function runImport(file: string): Promise<{ from: number; to: number }> {
  return new Promise((resolve, reject) => {
    const child = spawn('bun', ['--bun', importMain, file], {
      cwd: appRoot,
      env: process.env,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let out = '';
    child.stdout.on('data', (chunk: Buffer) => {
      out += chunk.toString('utf8');
      process.stdout.write(chunk);
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      const match = /imported (\d+) → (\d+)/.exec(out);
      if (code !== 0 || !match) {
        reject(new Error(code === 0 ? 'import finished without an epoch' : `import exited ${code}`));
        return;
      }
      resolve({ from: Number(match[1]), to: Number(match[2]) });
    });
  });
}

function nextBundle(dir: string, from: number): string | null {
  if (!existsSync(dir)) return null;
  let best: { to: number; path: string } | null = null;
  for (const name of readdirSync(dir)) {
    const range = bundleRange(name);
    if (!range || range.from !== from) continue;
    if (!best || range.to > best.to) best = { to: range.to, path: join(dir, name) };
  }
  return best?.path ?? null;
}

function bundleRange(name: string): { from: number; to: number } | null {
  const match = bundleName.exec(name);
  if (!match) return null;
  const from = Number(match[1]);
  const to = Number(match[2]);
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to)) return null;
  if (String(from) !== match[1] || String(to) !== match[2]) return null;
  return { from, to };
}

function storedEpoch(): number {
  const path = catalogPath();
  if (!existsSync(path)) return 0;
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const row = db.prepare('SELECT epoch FROM catalog WHERE id = 1').get();
    if (!row || typeof row !== 'object') return 0;
    const epoch = Reflect.get(row, 'epoch');
    return typeof epoch === 'number' ? epoch : 0;
  } catch {
    return 0;
  } finally {
    db.close();
  }
}
