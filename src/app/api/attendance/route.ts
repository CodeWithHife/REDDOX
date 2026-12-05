import { NextResponse } from "next/server";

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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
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
