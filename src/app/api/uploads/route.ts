import { NextRequest } from 'next/server';
import { writeFile, readFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

const UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads');

async function ensureDir() {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

// POST /api/uploads  — body: multipart/form-data with "file"
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return Response.json({ error: 'No file provided.' }, { status: 400 });
    }
    const allowed = ['image/png', 'image/jpeg'];
    if (!allowed.includes(file.type)) {
      return Response.json({ error: 'Only PNG or JPEG images are allowed.' }, { status: 400 });
    }
    if (file.size > 12 * 1024 * 1024) {
      return Response.json({ error: 'Image must be smaller than 12 MB.' }, { status: 400 });
    }

    await ensureDir();
    const ext = file.type === 'image/png' ? '.png' : '.jpg';
    const filename = `${randomUUID()}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(UPLOAD_DIR, filename), buffer);

    return Response.json({ path: `/api/uploads/${filename}`, name: file.name });
  } catch (err) {
    return Response.json({ error: 'Could not save image.' }, { status: 500 });
  }
}

// GET /api/uploads/<filename> — serve the image
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const filename = url.pathname.split('/').pop() ?? '';
  if (!filename || filename.includes('..') || filename.includes('/')) {
    return Response.json({ error: 'Invalid filename.' }, { status: 400 });
  }
  try {
    const buffer = await readFile(path.join(UPLOAD_DIR, filename));
    const ext = filename.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    return new Response(buffer, {
      headers: { 'Content-Type': ext, 'Cache-Control': 'public, max-age=31536000, immutable' },
    });
  } catch {
    return Response.json({ error: 'Not found.' }, { status: 404 });
  }
}