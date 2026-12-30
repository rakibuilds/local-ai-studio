import type { NextConfig } from "next";
import os from "os";

function getLocalLanIps(): string[] {
  const ips = new Set<string>(["localhost", "127.0.0.1", "0.0.0.0"]);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        ips.add(net.address);
      }
    }
  }
  return Array.from(ips);
}

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: getLocalLanIps(),
};

export default nextConfig;
