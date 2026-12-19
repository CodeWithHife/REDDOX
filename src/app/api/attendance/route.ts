import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";

export interface SyncedMemberSummary {
  id: number;
  n: string;
  d: string;
  ph?: string;
}

export interface SessionMeta {
  sessionId: string;
  churchName: string;
  category: string;
  title: string;
  date: string;
  time?: string;
  members?: SyncedMemberSummary[];
}

export interface LiveCheckInRecord {
  id: string;
  sessionId: string;
  mode: "member" | "visitor";
  memberId?: number;
  name: string;
  dept?: string;
  phone?: string;
  email?: string;
  gender?: string;
  dateOfBirth?: string;
  invitedBy?: string;
  notes?: string;
  time: string;
  createdAt: number;
  device: string;
}

interface AttendanceStore {
  sessions: Map<string, SessionMeta>;
  records: Map<string, LiveCheckInRecord[]>;
}

const globalForAttendance = globalThis as unknown as {
  __reddoxAttendanceStore?: AttendanceStore;
};

const store: AttendanceStore =
  globalForAttendance.__reddoxAttendanceStore ??
  (globalForAttendance.__reddoxAttendanceStore = {
    sessions: new Map<string, SessionMeta>(),
    records: new Map<string, LiveCheckInRecord[]>(),
  });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId");

  if (eventId) {
    if (!UUID_RE.test(eventId)) {
      return NextResponse.json({
        success: true,
        records: store.records.get(eventId) || [],
        members: [],
        visitors: [],
      });
    }

    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: context.error === "Unauthorized" ? 401 : 400 });
    }

    const [attendanceResult, membersResult, visitorsResult] = await Promise.all([
      context.supabase.from("attendance").select("*").eq("church_id", context.churchId).eq("event_id", eventId),
      context.supabase.from("members").select("*").eq("church_id", context.churchId).order("full_name"),
      context.supabase.from("visitors").select("*").eq("church_id", context.churchId).order("full_name"),
    ]);

    const error = attendanceResult.error || membersResult.error || visitorsResult.error;
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    return NextResponse.json({
      success: true,
      records: attendanceResult.data || [],
      members: membersResult.data || [],
      visitors: visitorsResult.data || [],
    });
  }

  const sessionId = searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json({
      success: true,
      sessions: Array.from(store.sessions.values()),
    });
  }

  return NextResponse.json({
    success: true,
    sessionMeta: store.sessions.get(sessionId) || null,
    records: store.records.get(sessionId) || [],
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body?.event_id || body?.eventId) {
      const context = await getChurchContext();
      if (!context.user || !context.churchId) {
        return NextResponse.json({ success: false, error: context.error }, { status: 401 });
      }

      const eventId = String(body.event_id || body.eventId);
      const memberId = body.member_id || body.memberId || null;
      const visitorId = body.visitor_id || body.visitorId || null;
      if (!memberId && !visitorId) {
        return NextResponse.json({ success: false, error: "Member or visitor id is required" }, { status: 400 });
      }
      if (!UUID_RE.test(eventId) || (memberId && !UUID_RE.test(String(memberId))) || (visitorId && !UUID_RE.test(String(visitorId)))) {
        return NextResponse.json({
          success: true,
          record: { id: `local-${Date.now()}`, event_id: eventId, member_id: memberId, visitor_id: visitorId },
        });
      }

      const { data, error } = await context.supabase
        .from("attendance")
        .insert({
          church_id: context.churchId,
          event_id: eventId,
          member_id: memberId,
          visitor_id: visitorId,
          checked_in_at: new Date().toISOString(),
        })
        .select("*")
        .single();

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, record: data });
    }

    if (body?.action === "sync") {
      const sessionId = String(body.sessionId || "");
      if (!sessionId) {
        return NextResponse.json({ success: false, error: "Missing sessionId" }, { status: 400 });
      }
      store.sessions.set(sessionId, {
        sessionId,
        churchName: String(body.churchName || "Grace Chapel"),
        category: String(body.category || "Sunday Celebration Service"),
        title: String(body.title || "Sunday Celebration Service"),
        date: String(body.date || "Today"),
        time: body.time ? String(body.time) : undefined,
        members: Array.isArray(body.members) ? body.members : undefined,
      });

      return NextResponse.json({
        success: true,
        sessionMeta: store.sessions.get(sessionId),
        records: store.records.get(sessionId) || [],
      });
    }

    const sessionId = String(body?.sessionId || "live-default");
    const name = String(body?.name || "").trim();
    const mode: "member" | "visitor" = body?.mode === "visitor" ? "visitor" : "member";

    if (!name) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name to check in." },
        { status: 400 }
      );
    }

    const existing = store.records.get(sessionId) || [];

    if (mode === "member" && body?.memberId !== undefined && body?.memberId !== null) {
      const numericMemberId = Number(body.memberId);
      const already = existing.find(
        (r) => r.mode === "member" && r.memberId === numericMemberId
      );
      if (already) {
        return NextResponse.json({
          success: true,
          duplicate: true,
          record: already,
          records: existing,
        });
      }
    }

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const record: LiveCheckInRecord = {
      id: mode === "visitor" ? `vis-${Date.now()}` : `qr-${Date.now()}`,
      sessionId,
      mode,
      memberId:
        body?.memberId !== undefined && body?.memberId !== null
          ? Number(body.memberId)
          : undefined,
      name,
      dept: body?.dept ? String(body.dept) : "General",
      phone: body?.phone ? String(body.phone) : "",
      email: body?.email ? String(body.email) : "",
      gender: body?.gender ? String(body.gender) : "Female",
      dateOfBirth: body?.dateOfBirth || body?.date_of_birth ? String(body.dateOfBirth || body.date_of_birth) : "",
      invitedBy: body?.invitedBy ? String(body.invitedBy) : "Live Link",
      notes: body?.notes ? String(body.notes) : "",
      time: timeFormatted,
      createdAt: Date.now(),
      device: "Live Check-In Link",
    };

    const updated = [record, ...existing];
    store.records.set(sessionId, updated);

    if (!store.sessions.has(sessionId) && (body?.churchName || body?.category)) {
      store.sessions.set(sessionId, {
        sessionId,
        churchName: String(body.churchName || "Grace Chapel"),
        category: String(body.category || "Sunday Celebration Service"),
        title: String(body.title || body.category || "Sunday Service"),
        date: String(body.date || "Today"),
      });
    }

    return NextResponse.json({
      success: true,
      record,
      records: updated,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to record check-in";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: 401 });
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const url = new URL(request.url);
  const eventId = String(body.event_id || body.eventId || url.searchParams.get("eventId") || "");
  const memberId = body.member_id || body.memberId || url.searchParams.get("memberId") || null;
  const visitorId = body.visitor_id || body.visitorId || url.searchParams.get("visitorId") || null;

  if (!eventId) return NextResponse.json({ success: false, error: "Event id is required" }, { status: 400 });
  if (!UUID_RE.test(eventId)) return NextResponse.json({ success: true });

  let query = context.supabase
    .from("attendance")
    .delete()
    .eq("church_id", context.churchId)
    .eq("event_id", eventId);

  if (memberId) query = query.eq("member_id", memberId);
  if (visitorId) query = query.eq("visitor_id", visitorId);

  const { error } = await query;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
