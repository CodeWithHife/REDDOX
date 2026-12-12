import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";

export async function GET(request: Request) {
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: context.error === "Unauthorized" ? 401 : 400 });
  }

  const search = new URL(request.url).searchParams.get("search")?.trim().toLowerCase();
  let query = context.supabase
    .from("sermons")
    .select("*")
    .eq("church_id", context.churchId)
    .order("sermon_date", { ascending: false });

  if (search) {
    query = query.or(`title.ilike.%${search}%,preacher.ilike.%${search}%,series.ilike.%${search}%`);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, records: data || [] });
}

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title || "").trim();
    if (!title) return NextResponse.json({ success: false, error: "Sermon title is required" }, { status: 400 });

    const { data, error } = await context.supabase
      .from("sermons")
      .insert({
        church_id: context.churchId,
        title,
        preacher: body.preacher || null,
        series: body.series || null,
        sermon_date: body.sermon_date || new Date().toISOString().slice(0, 10),
        notes: body.notes || null,
        media_url: body.media_url || null,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, record: data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Sermon id is required" }, { status: 400 });

  const { error } = await context.supabase
    .from("sermons")
    .delete()
    .eq("id", id)
    .eq("church_id", context.churchId);

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
