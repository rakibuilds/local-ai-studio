import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const KEYS = ['chats', 'memories', 'skills'] as const;
const fileFor = (key: string) => path.join(DATA_DIR, `${key}.json`);

// null means "file does not exist". Any other problem is a real error.
async function readJson(file: string): Promise<any> {
  try {
    return JSON.parse(await fs.readFile(file, 'utf-8'));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
}

// Keep a backup, then swap in the new file in one step
async function writeJson(file: string, data: unknown) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.copyFile(file, `${file}.bak`).catch((e) => { if (e.code !== 'ENOENT') throw e; });
  await fs.writeFile(`${file}.tmp`, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(`${file}.tmp`, file);
}

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [chats, memories, skills] = await Promise.all(
      KEYS.map(async (k) => (await readJson(fileFor(k))) ?? []),
    );
    return NextResponse.json(
      { chats, memories, skills },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'Pragma': 'no-cache',
        },
      }
    );
  } catch (e) {
    console.error('Load failed:', e);
    return NextResponse.json({ error: 'Saved data could not be read.' }, { status: 500 });
  }
}

let queue: Promise<unknown> = Promise.resolve();

export async function POST(req: NextRequest) {
  // Blocks simple cross-site form posts
  if (!req.headers.get('content-type')?.startsWith('application/json')) {
    return NextResponse.json({ error: 'JSON only.' }, { status: 415 });
  }
  const body = await req.json().catch(() => null);
  if (!body || KEYS.some((k) => body[k] !== undefined && !Array.isArray(body[k]))) {
    return NextResponse.json({ error: 'Invalid data.' }, { status: 400 });
  }
  const job = queue.then(async () => {
    for (const k of KEYS) if (body[k] !== undefined) await writeJson(fileFor(k), body[k]);
  });
  queue = job.catch(() => {});
  try {
    await job;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('Save failed:', e);
    return NextResponse.json({ error: 'Could not save.' }, { status: 500 });
  }
}