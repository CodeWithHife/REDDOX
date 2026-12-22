import { NextResponse } from "next/server";
import {
  checkModuleAccess,
  getAdminSupabaseClient,
  getChurchContext,
} from "@/lib/supabaseChurchContext";

export async function GET(request: Request) {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, "notifications");
  if (denied) return denied;

  const db = getAdminSupabaseClient() || context.supabase;
  const unreadOnly = new URL(request.url).searchParams.get("unread") === "true";

  let query = db
    .from("notifications")
    .select("*")
    .eq("church_id", context.churchId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (unreadOnly) query = query.eq("is_read", false);

  const { data, error } = await query;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, records: data || [] });
}

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "notifications", { leadershipOnly: true });
    if (denied) return denied;

    const db = getAdminSupabaseClient() || context.supabase;
    const body = await request.json();
    const { data, error } = await db
      .from("notifications")
      .insert({
        church_id: context.churchId,
        title: body.title,
        message: body.message || null,
        notification_type: body.notification_type || body.type || "general",
        is_read: false,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, record: data });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Invalid request" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "notifications");
    if (denied) return denied;

    const db = getAdminSupabaseClient() || context.supabase;
    const body = await request.json();
    if (body.all) {
      const { error } = await db
        .from("notifications")
        .update({ is_read: true })
        .eq("church_id", context.churchId)
        .eq("is_read", false);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    if (!body.id) {
      return NextResponse.json({ success: false, error: "Notification id is required" }, { status: 400 });
    }
    const { error } = await db
      .from("notifications")
      .update({ is_read: body.is_read !== false })
      .eq("id", body.id)
      .eq("church_id", context.churchId);

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Invalid request" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, "notifications");
  if (denied) return denied;

  const db = getAdminSupabaseClient() || context.supabase;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const clearAll = searchParams.get("all") === "true";

  if (clearAll) {
    const { error } = await db
      .from("notifications")
      .delete()
      .eq("church_id", context.churchId);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (!id) {
    return NextResponse.json({ success: false, error: "Notification id is required" }, { status: 400 });
  }

  const { error } = await db
    .from("notifications")
    .delete()
    .eq("id", id)
    .eq("church_id", context.churchId);

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
