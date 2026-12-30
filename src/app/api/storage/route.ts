import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const CHATS_FILE = path.join(DATA_DIR, 'chats.json');
const MEMORIES_FILE = path.join(DATA_DIR, 'memories.json');
const SKILLS_FILE = path.join(DATA_DIR, 'skills.json');
const LEGACY_STUDIO_FILE = path.join(DATA_DIR, 'studio.json');

type StudioData = {
  chats: unknown[];
  memories: string[];
  skills: unknown[];
};

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonFile(filePath: string, data: unknown) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

async function migrateLegacyIfNeeded() {
  try {
    const legacyRaw = await fs.readFile(LEGACY_STUDIO_FILE, 'utf-8');
    const legacy = JSON.parse(legacyRaw);

    await fs.mkdir(DATA_DIR, { recursive: true });

    try { await fs.access(CHATS_FILE); } catch { await writeJsonFile(CHATS_FILE, legacy.chats || []); }
    try { await fs.access(MEMORIES_FILE); } catch { await writeJsonFile(MEMORIES_FILE, legacy.memories || []); }
    try { await fs.access(SKILLS_FILE); } catch { await writeJsonFile(SKILLS_FILE, legacy.skills || []); }
  } catch {
    // No legacy studio.json present; ignore
  }
}

export async function GET() {
  await migrateLegacyIfNeeded();

  const [chats, memories, skills] = await Promise.all([
    readJsonFile<unknown[]>(CHATS_FILE, []),
    readJsonFile<string[]>(MEMORIES_FILE, []),
    readJsonFile<unknown[]>(SKILLS_FILE, []),
  ]);

  return NextResponse.json({ chats, memories, skills });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const tasks: Promise<void>[] = [];

  if (body.chats !== undefined) {
    tasks.push(writeJsonFile(CHATS_FILE, body.chats));
  }
  if (body.memories !== undefined) {
    tasks.push(writeJsonFile(MEMORIES_FILE, body.memories));
  }
  if (body.skills !== undefined) {
    tasks.push(writeJsonFile(SKILLS_FILE, body.skills));
  }

  await Promise.all(tasks);
  return NextResponse.json({ ok: true });
}
