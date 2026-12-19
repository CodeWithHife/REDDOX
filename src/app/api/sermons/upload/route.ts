import { NextResponse } from "next/server";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_SERMON_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/x-wav",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "sermons");
    if (denied) return denied;

    const body = await request.json();
    const dataUrl = String(body.dataUrl || "");
    const fileName = String(body.fileName || "sermon-file").replace(/[^a-zA-Z0-9_.-]/g, "-");

    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return NextResponse.json({ success: false, error: "Invalid file data" }, { status: 400 });

    const contentType = match[1].toLowerCase().trim();
    if (!ALLOWED_SERMON_MIME_TYPES.has(contentType)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Unsupported file type. Allowed formats: PDF, DOC, DOCX, TXT, MP3, M4A, WAV, JPG, PNG, WEBP.",
        },
        { status: 415 }
      );
    }

    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length === 0 || bytes.length > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, error: "File size must be between 1 byte and 10 MB." },
        { status: 413 }
      );
    }

    const storagePath = `${context.churchId}/${Date.now()}-${fileName}`;

    const { error: uploadError } = await context.supabase.storage
      .from("sermons")
      .upload(storagePath, bytes, { contentType, upsert: false });

    if (uploadError) return NextResponse.json({ success: false, error: uploadError.message }, { status: 500 });

    const { data } = context.supabase.storage.from("sermons").getPublicUrl(storagePath);
    return NextResponse.json({ success: true, publicUrl: data.publicUrl, path: storagePath });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Upload failed" }, { status: 400 });
  }
}
