import { NextResponse } from "next/server";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";

export async function GET() {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, ["events", "attendance", "reports"]);
  if (denied) return denied;

  const { data, error } = await context.supabase
    .from("events")
    .select("*")
    .eq("church_id", context.churchId)
    .order("event_date", { ascending: true });

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, records: data || [] });
}

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, ["events", "attendance"]);
    if (denied) return denied;

    const body = await request.json();
    const title = String(body.title || body.t || "").trim();
    if (!title) return NextResponse.json({ success: false, error: "Event title is required" }, { status: 400 });

    const { data, error } = await context.supabase
      .from("events")
      .insert({
        church_id: context.churchId,
        title,
        event_type: body.event_type || body.category || "Church Event",
        event_date: body.event_date || body.date,
        location: body.location || null,
        description: body.description || null,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    try {
      await context.supabase.from("notifications").insert({
        church_id: context.churchId,
        title: `New service/event created: ${title}`,
        message: `${body.event_type || body.category || "Church Event"} scheduled${body.event_date || body.date ? ` for ${body.event_date || body.date}` : ""}.`,
        notification_type: "event",
        is_read: false,
      });
    } catch {
      // non-blocking
    }

    return NextResponse.json({ success: true, record: data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "events");
    if (denied) return denied;

    const body = await request.json();
    if (!body.id) return NextResponse.json({ success: false, error: "Event id is required" }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined || body.t !== undefined) updates.title = body.title ?? body.t;
    if (body.event_type !== undefined || body.category !== undefined) updates.event_type = body.event_type ?? body.category;
    if (body.event_date !== undefined || body.date !== undefined) updates.event_date = body.event_date ?? body.date;
    if (body.location !== undefined) updates.location = body.location;
    if (body.description !== undefined) updates.description = body.description;

    const { data, error } = await context.supabase
      .from("events")
      .update(updates)
      .eq("id", body.id)
      .eq("church_id", context.churchId)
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
  const denied = checkModuleAccess(context, "events", { leadershipOnly: true });
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Event id is required" }, { status: 400 });

  const { error } = await context.supabase
    .from("events")
    .delete()
    .eq("id", id)
    .eq("church_id", context.churchId);

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
