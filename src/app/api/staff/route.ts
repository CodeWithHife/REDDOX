import { NextResponse } from "next/server";

export interface SyncedStaffRecord {
  inviteId: string;
  churchName: string;
  n: string;
  e: string;
  ph: string;
  r: string;
  allowedViews: string[];
  s: "Invited" | "Active";
  inviteUrl?: string;
  workspaceName?: string;
  updatedAt: number;
}

const globalForStaff = globalThis as unknown as {
  __reddoxStaffStore?: Map<string, SyncedStaffRecord[]>;
};

const staffStore: Map<string, SyncedStaffRecord[]> =
  globalForStaff.__reddoxStaffStore ??
  (globalForStaff.__reddoxStaffStore = new Map<string, SyncedStaffRecord[]>());

function normalizeChurchKey(churchName: string) {
  return (churchName || "default").trim().toLowerCase();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const churchName = searchParams.get("church") || "Grace Chapel";
  const key = normalizeChurchKey(churchName);
  return NextResponse.json({
    success: true,
    records: staffStore.get(key) || [],
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const churchName = String(body?.churchName || "Grace Chapel");
    const key = normalizeChurchKey(churchName);
    const current = staffStore.get(key) || [];

    const inviteId = String(body?.inviteId || "");
    const email = String(body?.email || body?.e || "").trim();
    const name = String(body?.name || body?.n || "Team Member").trim();
    const phone = String(body?.phone || body?.ph || "").trim();
    const role = String(body?.role || body?.r || "Usher").trim();
    const allowedViews = Array.isArray(body?.allowedViews) ? body.allowedViews : [];
    const status: "Invited" | "Active" = body?.action === "activate" ? "Active" : "Invited";

    const matchIndex = current.findIndex(
      (item) =>
        (inviteId && item.inviteId === inviteId) ||
        (email && item.e && item.e.toLowerCase() === email.toLowerCase()) ||
        (item.n.toLowerCase() === name.toLowerCase() && item.r.toLowerCase() === role.toLowerCase())
    );

    const record: SyncedStaffRecord = {
      inviteId: inviteId || (matchIndex >= 0 ? current[matchIndex].inviteId : `inv-${Date.now()}`),
      churchName,
      n: name,
      e: email,
      ph: phone,
      r: role,
      allowedViews: allowedViews.length > 0 ? allowedViews : matchIndex >= 0 ? current[matchIndex].allowedViews : [],
      s: matchIndex >= 0 && current[matchIndex].s === "Active" && status === "Invited" ? "Active" : status,
      inviteUrl: body?.inviteUrl ? String(body.inviteUrl) : matchIndex >= 0 ? current[matchIndex].inviteUrl : undefined,
      workspaceName: `${role} Workspace`,
      updatedAt: Date.now(),
    };

    const next = [...current];
    if (matchIndex >= 0) {
      next[matchIndex] = record;
    } else {
      next.push(record);
    }

    staffStore.set(key, next);

    return NextResponse.json({
      success: true,
      record,
      records: next,
    });
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request payload" }, { status: 400 });
  }
}
