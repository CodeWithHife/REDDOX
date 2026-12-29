import { NextResponse } from "next/server";
import os from "os";

export async function GET(request: Request) {
  const rawConfiguredUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "");

  const isLocalOrVercel = (val: string) =>
    /localhost|127\.0\.0\.1|\.vercel\.app\/?$/i.test(val.trim());

  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const requestHostOrigin =
    forwardedHost && !isLocalOrVercel(forwardedHost)
      ? `${forwardedProto}://${forwardedHost}`
      : "";

  const configuredPublicUrl =
    rawConfiguredUrl && !isLocalOrVercel(rawConfiguredUrl)
      ? rawConfiguredUrl.trim().replace(/\/+$/, "")
      : requestHostOrigin || "https://reddox.app";

  const url = new URL(request.url);
  const port = url.port || "3000";

  // Pick the first non-internal IPv4 LAN address for local network mobile scanning
  let lanIp: string | null = null;
  const interfaces = os.networkInterfaces();
  for (const ifaceList of Object.values(interfaces)) {
    if (!ifaceList) continue;
    for (const info of ifaceList) {
      if (info.family === "IPv4" && !info.internal) {
        // Prefer standard private Wi-Fi/Ethernet subnets (192.168.x.x or 10.x.x.x)
        if (!lanIp || info.address.startsWith("192.168.") || info.address.startsWith("10.")) {
          lanIp = info.address;
          if (info.address.startsWith("192.168.")) break;
        }
      }
    }
  }

  return NextResponse.json({
    publicUrl: configuredPublicUrl || null,
    lanUrl: lanIp ? `http://${lanIp}:${port}` : null,
  });
}
