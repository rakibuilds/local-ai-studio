import { readFile } from 'fs/promises';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads');

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  if (!/^[a-f0-9-]+\.(png|jpg)$/i.test(filename)) {
    return Response.json({ error: 'Invalid filename.' }, { status: 400 });
  }

  try {
    const buffer = await readFile(path.join(UPLOAD_DIR, filename));
    const contentType = filename.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    return new Response(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return Response.json({ error: 'Not found.' }, { status: 404 });
  }
}
