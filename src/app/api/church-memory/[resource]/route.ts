import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";

const allowedResources = new Set([
  "meetings",
  "decisions",
  "timeline",
  "documents",
  "handovers",
  "weekly-reports",
]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  const { resource } = await params;
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: context.error === "Unauthorized" ? 401 : 400 });
  }
  if (!allowedResources.has(resource)) {
    return NextResponse.json({ success: false, error: "Unknown Church Memory resource" }, { status: 404 });
  }

  const url = new URL(request.url);
  const search = url.searchParams.get("search")?.trim();
  const department = url.searchParams.get("department")?.trim();
  const meetingId = url.searchParams.get("meetingId");

  const table =
    resource === "meetings" ? "church_meetings" :
    resource === "decisions" ? "church_decisions" :
    resource === "timeline" ? "church_timeline" :
    resource === "documents" ? "church_documents" :
    resource === "handovers" ? "leadership_handovers" : "weekly_reports";

  let query = context.supabase.from(table).select("*").eq("church_id", context.churchId);

  if (resource === "meetings") {
    query = query.order("meeting_date", { ascending: false });
    if (context.profile?.role !== "admin" && context.profile?.role !== "pastor") {
      query = query.eq("is_confidential", false);
    }
  } else if (resource === "decisions") {
    query = query.order("deadline", { ascending: true, nullsFirst: false });
    if (meetingId) query = query.eq("meeting_id", meetingId);
    if (department) query = query.eq("department", department);
  } else if (resource === "timeline") {
    query = query.order("event_date", { ascending: false });
  } else if (resource === "documents") {
    query = query.order("created_at", { ascending: false });
  } else if (resource === "handovers") {
    query = query.order("handover_date", { ascending: false });
  } else {
    query = query.order("week_start", { ascending: false });
  }

  if (search) {
    if (resource === "meetings") query = query.or(`title.ilike.%${search}%,notes.ilike.%${search}%`);
    if (resource === "decisions") query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%,assigned_to_name.ilike.%${search}%`);
    if (resource === "timeline") query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    if (resource === "documents") query = query.or(`title.ilike.%${search}%,file_name.ilike.%${search}%,department.ilike.%${search}%`);
    if (resource === "handovers") query = query.or(`outgoing_leader_name.ilike.%${search}%,incoming_leader_name.ilike.%${search}%,department_or_role.ilike.%${search}%`);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, records: data || [] });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  try {
    const { resource } = await params;
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }
    if (!allowedResources.has(resource) || resource === "weekly-reports") {
      return NextResponse.json({ success: false, error: "Invalid resource" }, { status: 404 });
    }

    const body = await request.json();
    const table =
      resource === "meetings" ? "church_meetings" :
      resource === "decisions" ? "church_decisions" :
      resource === "timeline" ? "church_timeline" :
      resource === "documents" ? "church_documents" : "leadership_handovers";

    const payload: Record<string, unknown> = { ...body, church_id: context.churchId, created_by: context.user.id };
    delete payload.id;

    if (resource === "meetings" && body.is_confidential && !["admin", "pastor"].includes(context.profile?.role || "")) {
      return NextResponse.json({ success: false, error: "Only admins and pastors can create confidential meetings" }, { status: 403 });
    }

    if (resource === "decisions" && body.status === "Completed") {
      payload.completed_at = body.completed_at || new Date().toISOString();
    }

    const { data, error } = await context.supabase.from(table).insert(payload).select("*").single();
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, record: data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  try {
    const { resource } = await params;
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }

    const body = await request.json();
    if (!body.id) return NextResponse.json({ success: false, error: "Record id is required" }, { status: 400 });

    const table =
      resource === "meetings" ? "church_meetings" :
      resource === "decisions" ? "church_decisions" :
      resource === "timeline" ? "church_timeline" :
      resource === "documents" ? "church_documents" : "leadership_handovers";

    const updates = { ...body };
    delete updates.id;
    delete updates.church_id;
    updates.updated_at = new Date().toISOString();

    if (resource === "decisions" && body.status === "Completed") {
      updates.completed_at = body.completed_at || new Date().toISOString();
    }

    if (resource === "meetings" && body.is_confidential && !["admin", "pastor"].includes(context.profile?.role || "")) {
      return NextResponse.json({ success: false, error: "Only admins and pastors can mark meetings confidential" }, { status: 403 });
    }

    const { data, error } = await context.supabase
      .from(table)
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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ resource: string }> }
) {
  const { resource } = await params;
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: 401 });
  }

  if (context.profile?.role !== "admin") {
    return NextResponse.json({ success: false, error: "Historical records can only be deleted by an administrator" }, { status: 403 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Record id is required" }, { status: 400 });

  const table =
    resource === "meetings" ? "church_meetings" :
    resource === "decisions" ? "church_decisions" :
    resource === "timeline" ? "church_timeline" :
    resource === "documents" ? "church_documents" :
    resource === "handovers" ? "leadership_handovers" : "";

  if (!table) return NextResponse.json({ success: false, error: "Invalid resource" }, { status: 404 });

  if (resource === "meetings") {
    const { error } = await context.supabase.from(table).update({ is_archived: true }).eq("id", id).eq("church_id", context.churchId);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  } else {
    const { error } = await context.supabase.from(table).delete().eq("id", id).eq("church_id", context.churchId);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
