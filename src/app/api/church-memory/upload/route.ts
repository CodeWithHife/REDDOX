import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";

const allowedTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
]);

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }

    const body = await request.json();
    const dataUrl = String(body.dataUrl || "");
    const fileName = String(body.fileName || "church-memory-file").replace(/[^a-zA-Z0-9_.-]/g, "-");
    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (!match) return NextResponse.json({ success: false, error: "Invalid file data" }, { status: 400 });

    const mimeType = match[1];
    if (!allowedTypes.has(mimeType)) return NextResponse.json({ success: false, error: "Unsupported file type" }, { status: 400 });

    const bytes = Buffer.from(match[2], "base64");
    if (bytes.byteLength > 10 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "File exceeds the 10 MB limit" }, { status: 400 });
    }

    const path = `${context.churchId}/${Date.now()}-${fileName}`;
    const { error } = await context.supabase.storage.from("church-memory").upload(path, bytes, {
      contentType: mimeType,
      upsert: false,
    });
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    return NextResponse.json({ success: true, path, fileName, mimeType, fileSize: bytes.byteLength });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Upload failed" }, { status: 400 });
  }
}

export async function GET(request: Request) {
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: 401 });
  }

  const path = new URL(request.url).searchParams.get("path") || "";
  if (!path.startsWith(`${context.churchId}/`)) {
    return NextResponse.json({ success: false, error: "File not found in this church workspace" }, { status: 404 });
  }

  const { data, error } = await context.supabase.storage
    .from("church-memory")
    .createSignedUrl(path, 300);
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, signedUrl: data.signedUrl });
}
