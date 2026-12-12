import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }

    const body = await request.json();
    const dataUrl = String(body.dataUrl || "");
    const fileName = String(body.fileName || "sermon-file").replace(/[^a-zA-Z0-9_.-]/g, "-");

    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (!match) return NextResponse.json({ success: false, error: "Invalid file data" }, { status: 400 });

    const contentType = match[1];
    const bytes = Buffer.from(match[2], "base64");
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
