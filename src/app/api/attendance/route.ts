import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CHECKIN_RATE_WINDOW_MS = 10 * 60 * 1000;
const CHECKIN_RATE_MAX = 25;
const checkinRateBuckets = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const windowStart = now - CHECKIN_RATE_WINDOW_MS;
  const recent = (checkinRateBuckets.get(key) || []).filter((ts) => ts > windowStart);
  if (recent.length >= CHECKIN_RATE_MAX) {
    checkinRateBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  checkinRateBuckets.set(key, recent);
  if (checkinRateBuckets.size > 1000) {
    for (const [k, list] of checkinRateBuckets.entries()) {
      if (list.every((ts) => ts <= windowStart)) {
        checkinRateBuckets.delete(k);
      }
    }
  }
  return false;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function escapeIlikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createAdminClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function insertAttendanceWithFallback(
  supabase: any,
  payload: {
    church_id: string;
    event_id: string;
    member_id?: string | null;
    visitor_id?: string | null;
    checked_in_at: string;
    check_in_method?: string;
  }
) {
  let result = await supabase
    .from("attendance")
    .insert(payload)
    .select("*")
    .single();

  if (result.error && /check_in_method/i.test(result.error.message)) {
    const { check_in_method: _ignored, ...withoutMethod } = payload;
    result = await supabase
      .from("attendance")
      .insert(withoutMethod)
      .select("*")
      .single();
  }

  return result;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId") || searchParams.get("sessionId") || "";
  const isPublic = searchParams.get("public") === "1";

  if (!eventId) {
    return NextResponse.json(
      { success: false, error: "eventId is required" },
      { status: 400 }
    );
  }

  if (!UUID_RE.test(eventId)) {
    return NextResponse.json(
      { success: false, error: "A valid attendance session UUID is required" },
      { status: 400 }
    );
  }

  if (isPublic) {
    const adminSupabase = getAdminSupabase();
    const context = adminSupabase ? null : await getChurchContext();
    const db = adminSupabase || (context?.user ? context.supabase : null);

    if (!db) {
      return NextResponse.json(
        {
          success: false,
          error: "Public QR check-in requires SUPABASE_SERVICE_ROLE_KEY to be configured on the server.",
        },
        { status: 500 }
      );
    }

    const { data: event, error: eventError } = await db
      .from("events")
      .select("id,church_id,title,event_type,event_date,location")
      .eq("id", eventId)
      .maybeSingle();

    if (eventError) {
      return NextResponse.json({ success: false, error: eventError.message }, { status: 500 });
    }
    if (!event) {
      return NextResponse.json({ success: false, error: "Attendance session not found" }, { status: 404 });
    }

    const [churchResult, countResult] = await Promise.all([
      db.from("churches").select("id,name").eq("id", event.church_id).maybeSingle(),
      db
        .from("attendance")
        .select("id", { count: "exact", head: true })
        .eq("church_id", event.church_id)
        .eq("event_id", event.id),
    ]);

    return NextResponse.json({
      success: true,
      sessionMeta: {
        sessionId: event.id,
        churchId: event.church_id,
        churchName: churchResult.data?.name || "Church Workspace",
        category: event.event_type || "Sunday Celebration Service",
        title: event.title || "Sunday Celebration Service",
        date: event.event_date || new Date().toISOString().slice(0, 10),
        location: event.location || "Main Sanctuary",
      },
      count: countResult.count || 0,
    });
  }

  const context = await getChurchContext();
  const denied = checkModuleAccess(context, ["attendance", "reports"]);
  if (denied) return denied;

  const [attendanceResult, membersResult, visitorsResult] = await Promise.all([
    context.supabase
      .from("attendance")
      .select("*")
      .eq("church_id", context.churchId)
      .eq("event_id", eventId)
      .order("checked_in_at", { ascending: false }),
    context.supabase
      .from("members")
      .select("id,full_name,department,phone,email")
      .eq("church_id", context.churchId)
      .order("full_name"),
    context.supabase
      .from("visitors")
      .select("*")
      .eq("church_id", context.churchId)
      .order("created_at", { ascending: false }),
  ]);

  const error = attendanceResult.error || membersResult.error || visitorsResult.error;
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    records: attendanceResult.data || [],
    members: membersResult.data || [],
    visitors: visitorsResult.data || [],
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Public QR Check-In Flow (from /portal/checkin)
    if (body?.mode === "member" || body?.mode === "visitor") {
      const eventId = String(body.event_id || body.eventId || body.sessionId || "").trim();
      if (!UUID_RE.test(eventId)) {
        return NextResponse.json(
          { success: false, error: "Invalid attendance session link. Please scan an active service QR code." },
          { status: 400 }
        );
      }

      const clientIp = getClientIp(request);
      if (isRateLimited(`${clientIp}:${eventId}`)) {
        return NextResponse.json(
          { success: false, error: "Too many check-in attempts. Please wait a few minutes and try again." },
          { status: 429 }
        );
      }

      const adminSupabase = getAdminSupabase();
      const context = adminSupabase ? null : await getChurchContext();
      const db = adminSupabase || (context?.user ? context.supabase : null);

      if (!db) {
        return NextResponse.json(
          {
            success: false,
            error: "Server configuration missing SUPABASE_SERVICE_ROLE_KEY for public check-in.",
          },
          { status: 500 }
        );
      }

      const { data: event, error: eventError } = await db
        .from("events")
        .select("id,church_id,title,event_type")
        .eq("id", eventId)
        .maybeSingle();

      if (eventError) {
        return NextResponse.json({ success: false, error: eventError.message }, { status: 500 });
      }
      if (!event) {
        return NextResponse.json({ success: false, error: "Service session not found." }, { status: 404 });
      }

      const churchId = event.church_id as string;
      const nowIso = new Date().toISOString();
      const todayIso = nowIso.slice(0, 10);

      if (body.mode === "member") {
        const name = String(body.name || "").trim().slice(0, 120);
        if (!name) {
          return NextResponse.json({ success: false, error: "Please enter your full name." }, { status: 400 });
        }

        let memberRecord: any = null;
        const requestedMemberId = body.memberId ? String(body.memberId).trim() : "";

        if (UUID_RE.test(requestedMemberId)) {
          const { data } = await db
            .from("members")
            .select("id,full_name,department")
            .eq("id", requestedMemberId)
            .eq("church_id", churchId)
            .maybeSingle();
          memberRecord = data;
        }

        if (!memberRecord) {
          const { data } = await db
            .from("members")
            .select("id,full_name,department")
            .eq("church_id", churchId)
            .ilike("full_name", escapeIlikePattern(name))
            .limit(1)
            .maybeSingle();
          memberRecord = data;
        }

        if (!memberRecord) {
          return NextResponse.json(
            {
              success: false,
              code: "MEMBER_NOT_FOUND",
              error:
                "Member not found in the church directory. Please check your full name spelling or check in as a First-Time Visitor.",
            },
            { status: 404 }
          );
        }

        const { data: existingAttendance } = await db
          .from("attendance")
          .select("id,checked_in_at")
          .eq("church_id", churchId)
          .eq("event_id", event.id)
          .eq("member_id", memberRecord.id)
          .maybeSingle();

        if (existingAttendance) {
          return NextResponse.json({
            success: true,
            duplicate: true,
            record: existingAttendance,
            member: {
              id: memberRecord.id,
              full_name: memberRecord.full_name,
              department: memberRecord.department || "General",
            },
          });
        }

        const { data: attendanceRow, error: attendanceError } = await insertAttendanceWithFallback(db, {
          church_id: churchId,
          event_id: event.id,
          member_id: memberRecord.id,
          checked_in_at: nowIso,
          check_in_method: "qr",
        });

        if (attendanceError) {
          return NextResponse.json({ success: false, error: attendanceError.message }, { status: 500 });
        }

        try {
          await db.from("notifications").insert({
            church_id: churchId,
            title: `QR check-in: ${memberRecord.full_name}`,
            message: `${memberRecord.full_name} checked into ${event.title || event.event_type || "Service"} via QR code.`,
            notification_type: "attendance",
            is_read: false,
          });
        } catch {
          // non-blocking
        }

        return NextResponse.json({
          success: true,
          record: attendanceRow,
          member: {
            id: memberRecord.id,
            full_name: memberRecord.full_name,
            department: memberRecord.department || "General",
          },
        });
      }

      // First-Time Visitor QR Check-In
      const visName = String(body.name || "").trim().slice(0, 120);
      const visPhone = String(body.phone || "").trim().slice(0, 40);
      if (!visName) {
        return NextResponse.json({ success: false, error: "Please enter your full name." }, { status: 400 });
      }
      if (!visPhone) {
        return NextResponse.json({ success: false, error: "Please enter your phone number." }, { status: 400 });
      }

      const dobValue = body.dateOfBirth || body.date_of_birth || null;
      const baseNotes = String(body.notes || "").trim().slice(0, 500);
      const visitorPayload: Record<string, unknown> = {
        church_id: churchId,
        full_name: visName,
        phone: visPhone,
        email: body.email ? String(body.email).trim().slice(0, 160) : null,
        visit_date: todayIso,
        invited_by: body.invitedBy ? String(body.invitedBy).trim().slice(0, 120) : "QR Live Check-In",
        follow_up_status: "pending",
        notes: baseNotes || `First-time guest at ${event.title || event.event_type || "Service"}`,
      };
      if (dobValue) {
        visitorPayload.date_of_birth = String(dobValue).slice(0, 32);
      }

      let { data: visitorRecord, error: visitorError } = await db
        .from("visitors")
        .insert(visitorPayload)
        .select("*")
        .single();

      if (visitorError && /date_of_birth/i.test(visitorError.message)) {
        delete visitorPayload.date_of_birth;
        if (dobValue) {
          visitorPayload.notes = `[DOB: ${dobValue}] ${visitorPayload.notes}`;
        }
        const retry = await db
          .from("visitors")
          .insert(visitorPayload)
          .select("*")
          .single();
        visitorRecord = retry.data;
        visitorError = retry.error;
      }

      if (visitorError || !visitorRecord) {
        return NextResponse.json(
          { success: false, error: visitorError?.message || "Could not record visitor check-in." },
          { status: 500 }
        );
      }

      const { data: attendanceRow, error: attendanceError } = await insertAttendanceWithFallback(db, {
        church_id: churchId,
        event_id: event.id,
        visitor_id: visitorRecord.id,
        checked_in_at: nowIso,
        check_in_method: "qr",
      });

      if (attendanceError) {
        return NextResponse.json({ success: false, error: attendanceError.message }, { status: 500 });
      }

      await db.from("notifications").insert({
        church_id: churchId,
        title: `Live QR check-in visitor: ${visName}`,
        message: `Checked in at ${event.title || "Service"} (${visPhone}).`,
        notification_type: "visitor",
        is_read: false,
      });

      return NextResponse.json({
        success: true,
        record: attendanceRow,
        visitor: visitorRecord,
      });
    }

    // Authenticated Portal Attendance Check-In (Manual / Batch / Usher QR)
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "attendance");
    if (denied) return denied;

    const eventId = String(body.event_id || body.eventId || "").trim();
    if (!UUID_RE.test(eventId)) {
      return NextResponse.json(
        { success: false, error: "A valid attendance session UUID is required" },
        { status: 400 }
      );
    }

    if (body.markAll && Array.isArray(body.memberIds)) {
      const validIds = body.memberIds
        .map((id: unknown) => String(id))
        .filter((id: string) => UUID_RE.test(id));
      if (validIds.length === 0) {
        return NextResponse.json({ success: true, records: [] });
      }

      const { data: existingRows } = await context.supabase
        .from("attendance")
        .select("member_id")
        .eq("church_id", context.churchId)
        .eq("event_id", eventId)
        .in("member_id", validIds);

      const alreadySet = new Set((existingRows || []).map((r: any) => r.member_id));
      const nowIso = new Date().toISOString();
      const rowsToInsert = validIds
        .filter((id: string) => !alreadySet.has(id))
        .map((memberId: string) => ({
          church_id: context.churchId,
          event_id: eventId,
          member_id: memberId,
          checked_in_at: nowIso,
          check_in_method: "manual",
        }));

      if (rowsToInsert.length === 0) {
        return NextResponse.json({ success: true, records: [] });
      }

      let insertResult = await context.supabase
        .from("attendance")
        .insert(rowsToInsert)
        .select("*");

      if (insertResult.error && /check_in_method/i.test(insertResult.error.message)) {
        const stripped = rowsToInsert.map(({ check_in_method: _m, ...rest }: any) => rest);
        insertResult = await context.supabase
          .from("attendance")
          .insert(stripped)
          .select("*");
      }

      if (insertResult.error) {
        return NextResponse.json({ success: false, error: insertResult.error.message }, { status: 500 });
      }

      try {
        await context.supabase.from("notifications").insert({
          church_id: context.churchId,
          title: `Attendance updated: ${rowsToInsert.length} members marked present`,
          message: `${rowsToInsert.length} church member(s) were checked in manually.`,
          notification_type: "attendance",
          is_read: false,
        });
      } catch {
        // non-blocking
      }

      return NextResponse.json({ success: true, records: insertResult.data || [] });
    }

    const memberId = body.member_id || body.memberId || null;
    const visitorId = body.visitor_id || body.visitorId || null;
    if (!memberId && !visitorId) {
      return NextResponse.json({ success: false, error: "Member or visitor id is required" }, { status: 400 });
    }
    if ((memberId && !UUID_RE.test(String(memberId))) || (visitorId && !UUID_RE.test(String(visitorId)))) {
      return NextResponse.json({ success: false, error: "Invalid member or visitor id" }, { status: 400 });
    }

    const method = body.check_in_method === "qr" ? "qr" : "manual";
    const { data, error } = await insertAttendanceWithFallback(context.supabase, {
      church_id: context.churchId!,
      event_id: eventId,
      member_id: memberId ? String(memberId) : null,
      visitor_id: visitorId ? String(visitorId) : null,
      checked_in_at: new Date().toISOString(),
      check_in_method: method,
    });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    try {
      let personName = "Worshipper";
      if (memberId) {
        const { data: mRow } = await context.supabase
          .from("members")
          .select("full_name")
          .eq("id", String(memberId))
          .maybeSingle();
        if (mRow?.full_name) personName = mRow.full_name;
      } else if (visitorId) {
        const { data: vRow } = await context.supabase
          .from("visitors")
          .select("full_name")
          .eq("id", String(visitorId))
          .maybeSingle();
        if (vRow?.full_name) personName = vRow.full_name;
      }

      await context.supabase.from("notifications").insert({
        church_id: context.churchId,
        title: `Attendance check-in (${method.toUpperCase()}): ${personName}`,
        message: `${personName} was marked present for the service.`,
        notification_type: "attendance",
        is_read: false,
      });
    } catch {
      // non-blocking
    }

    return NextResponse.json({ success: true, record: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to record check-in";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, "attendance");
  if (denied) return denied;

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const url = new URL(request.url);
  const attendanceId = String(body.id || url.searchParams.get("id") || "").trim();
  const eventId = String(body.event_id || body.eventId || url.searchParams.get("eventId") || "").trim();
  const memberId = body.member_id || body.memberId || url.searchParams.get("memberId") || null;
  const visitorId = body.visitor_id || body.visitorId || url.searchParams.get("visitorId") || null;
  const clearAll = body.clearAll === true || url.searchParams.get("clearAll") === "true";

  if (attendanceId && UUID_RE.test(attendanceId)) {
    const { error } = await context.supabase
      .from("attendance")
      .delete()
      .eq("id", attendanceId)
      .eq("church_id", context.churchId);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (!eventId || !UUID_RE.test(eventId)) {
    return NextResponse.json({ success: false, error: "A valid eventId is required" }, { status: 400 });
  }

  if (!clearAll && !memberId && !visitorId) {
    return NextResponse.json({ success: false, error: "Specify member_id, visitor_id, or clearAll" }, { status: 400 });
  }

  let query = context.supabase
    .from("attendance")
    .delete()
    .eq("church_id", context.churchId)
    .eq("event_id", eventId);

  if (memberId) query = query.eq("member_id", String(memberId));
  if (visitorId) query = query.eq("visitor_id", String(visitorId));

  const { error } = await query;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
