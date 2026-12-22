import { NextResponse } from "next/server";
import {
  checkModuleAccess,
  createChurchNotification,
  getChurchContext,
} from "@/lib/supabaseChurchContext";

function extractDobFromNotes(notes?: string | null): { dob: string | null; cleanNotes: string } {
  const raw = String(notes || "");
  const match = raw.match(/\[DOB:\s*(\d{4}-\d{2}-\d{2})\]\s*/i);
  if (!match) return { dob: null, cleanNotes: raw };
  return {
    dob: match[1],
    cleanNotes: raw.replace(match[0], "").trim(),
  };
}

function mapVisitor(visitor: any) {
  const { dob: noteDob, cleanNotes } = extractDobFromNotes(visitor.notes);
  return {
    id: visitor.id,
    n: visitor.full_name,
    d: visitor.visit_date ? new Date(`${visitor.visit_date}T12:00:00`).toLocaleString("en", { month: "short", day: "numeric", year: "numeric" }) : "Today",
    w: visitor.invited_by || "Unassigned",
    s: visitor.follow_up_status === "contacted" ? "Contacted" : visitor.follow_up_status === "converted" ? "Converted" : "New",
    nt: cleanNotes,
    ph: visitor.phone || "",
    email: visitor.email || "",
    dob: visitor.date_of_birth || noteDob || "",
  };
}

export async function GET() {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, ["visitors", "attendance", "reports"]);
  if (denied) return denied;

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
    const denied = checkModuleAccess(context, ["visitors", "attendance"]);
    if (denied) return denied;

    const body = await request.json();

    if (body.action === "convert") {
      const convertDenied = checkModuleAccess(context, "members");
      if (convertDenied) return convertDenied;
      const visitorId = String(body.id || "");
      if (!visitorId) return NextResponse.json({ success: false, error: "Visitor id is required" }, { status: 400 });

      const { data: visitor, error: visitorError } = await context.supabase
        .from("visitors")
        .select("*")
        .eq("id", visitorId)
        .eq("church_id", context.churchId)
        .single();

      if (visitorError || !visitor) return NextResponse.json({ success: false, error: "Visitor not found" }, { status: 404 });

      const { dob: noteDob } = extractDobFromNotes(visitor.notes);
      const { error: memberError } = await context.supabase.from("members").insert({
        church_id: context.churchId,
        full_name: visitor.full_name,
        phone: visitor.phone,
        email: visitor.email,
        date_of_birth: visitor.date_of_birth || noteDob || null,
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

    const dobValue = body.date_of_birth || body.dob || null;
    const baseNotes = String(body.notes || body.nt || "").trim();

    const insertPayload: Record<string, unknown> = {
      church_id: context.churchId,
      full_name: fullName,
      phone: body.phone || body.ph || null,
      email: body.email || null,
      visit_date: body.visit_date || new Date().toISOString().slice(0, 10),
      invited_by: body.invited_by || body.w || null,
      follow_up_status: body.follow_up_status || "pending",
      notes: baseNotes || null,
    };

    if (dobValue) {
      insertPayload.date_of_birth = dobValue;
    }

    let { data, error } = await context.supabase
      .from("visitors")
      .insert(insertPayload)
      .select("*")
      .single();

    if (error && /date_of_birth/i.test(error.message)) {
      delete insertPayload.date_of_birth;
      if (dobValue) {
        insertPayload.notes = `[DOB: ${dobValue}]${baseNotes ? ` ${baseNotes}` : ""}`;
      }
      const fallback = await context.supabase
        .from("visitors")
        .insert(insertPayload)
        .select("*")
        .single();
      data = fallback.data;
      error = fallback.error;
    }

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    await createChurchNotification(context.supabase, {
      churchId: context.churchId!,
      title: `New visitor: ${fullName}`,
      message: "A new first-time visitor was added and needs pastoral follow-up.",
      notificationType: "visitor",
    });

    return NextResponse.json({ success: true, record: mapVisitor(data) });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, ["visitors", "attendance"]);
    if (denied) return denied;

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
