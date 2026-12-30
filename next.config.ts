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

// GitHub Pages build uses static export with a basePath.
// Local dev/start uses standalone so Ollama + API routes work.
const isPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  ...(isPages
    ? {
        output: "export",
        basePath: "/local-ai-studio",
        images: { unoptimized: true },
      }
    : {
        output: "standalone",
        allowedDevOrigins: getLocalLanIps(),
      }),
};

export default nextConfig;