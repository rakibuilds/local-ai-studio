import { NextResponse } from 'next/server';
import os from 'os';

export async function GET() {
  const addresses: { name: string; ip: string; url: string }[] = [];
  const nets = os.networkInterfaces();
  const port = process.env.PORT || '3000';

  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push({
          name,
          ip: net.address,
          url: `http://${net.address}:${port}`,
        });
      }
    }
  }

  // Prefer Wi-Fi / hotspot adapters first
  addresses.sort((a, b) => {
    const aWifi = /wi-fi|wlan|wireless|hotspot/i.test(a.name) ? -1 : 1;
    const bWifi = /wi-fi|wlan|wireless|hotspot/i.test(b.name) ? -1 : 1;
    return aWifi - bWifi;
  });

  return NextResponse.json({
    primaryUrl: addresses[0]?.url || `http://localhost:${port}`,
    addresses,
  });
}
