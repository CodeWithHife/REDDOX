import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";

function mapVisitor(visitor: any) {
  return {
    id: visitor.id,
    n: visitor.full_name,
    d: visitor.visit_date ? new Date(`${visitor.visit_date}T12:00:00`).toLocaleString("en", { month: "short", day: "numeric", year: "numeric" }) : "Today",
    w: visitor.invited_by || "Unassigned",
    s: visitor.follow_up_status === "contacted" ? "Contacted" : visitor.follow_up_status === "converted" ? "Converted" : "New",
    nt: visitor.notes || "",
    ph: visitor.phone || "",
    email: visitor.email || "",
  };
}

export async function GET() {
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: context.error === "Unauthorized" ? 401 : 400 });
  }

  const { data, error } = await context.supabase
    .from("visitors")
    .select("*")
    .eq("church_id", context.churchId)
    .order("visit_date", { ascending: false });

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, records: (data || []).map(mapVisitor) });
}

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }

    const body = await request.json();

    if (body.action === "convert") {
      const visitorId = String(body.id || "");
      if (!visitorId) return NextResponse.json({ success: false, error: "Visitor id is required" }, { status: 400 });

      const { data: visitor, error: visitorError } = await context.supabase
        .from("visitors")
        .select("*")
        .eq("id", visitorId)
        .eq("church_id", context.churchId)
        .single();

      if (visitorError || !visitor) return NextResponse.json({ success: false, error: "Visitor not found" }, { status: 404 });

      const { error: memberError } = await context.supabase.from("members").insert({
        church_id: context.churchId,
        full_name: visitor.full_name,
        phone: visitor.phone,
        email: visitor.email,
        address: null,
        department: "General",
        status: "active",
        joined_date: new Date().toISOString().slice(0, 10),
      });
      if (memberError) return NextResponse.json({ success: false, error: memberError.message }, { status: 500 });

      const { error: updateError } = await context.supabase
        .from("visitors")
        .update({ follow_up_status: "converted" })
        .eq("id", visitorId)
        .eq("church_id", context.churchId);
      if (updateError) return NextResponse.json({ success: false, error: updateError.message }, { status: 500 });

      return NextResponse.json({ success: true, status: "converted" });
    }

    const fullName = String(body.full_name || body.n || "").trim();
    if (!fullName) return NextResponse.json({ success: false, error: "Visitor name is required" }, { status: 400 });

    const { data, error } = await context.supabase
      .from("visitors")
      .insert({
        church_id: context.churchId,
        full_name: fullName,
        phone: body.phone || body.ph || null,
        email: body.email || null,
        visit_date: body.visit_date || new Date().toISOString().slice(0, 10),
        invited_by: body.invited_by || body.w || null,
        follow_up_status: body.follow_up_status || "pending",
        notes: body.notes || body.nt || null,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    await context.supabase.from("notifications").insert({
      church_id: context.churchId,
      title: `New visitor: ${fullName}`,
      message: "A new first-time visitor was added and needs pastoral follow-up.",
      notification_type: "visitor",
      is_read: false,
    });

    return NextResponse.json({ success: true, record: mapVisitor(data) });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }

    const body = await request.json();
    const statusMap: Record<string, string> = { New: "pending", Pending: "pending", Contacted: "contacted", Converted: "converted" };
    const followUpStatus = statusMap[String(body.status || body.follow_up_status)] || body.status || body.follow_up_status;

    const { data, error } = await context.supabase
      .from("visitors")
      .update({ follow_up_status: followUpStatus })
      .eq("id", body.id)
      .eq("church_id", context.churchId)
      .select("*")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, record: mapVisitor(data) });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}
