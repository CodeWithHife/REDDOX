import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";
import { isLeadershipRoleName } from "@/lib/rbac";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEADCOUNT_MARKER_RE = /\n?\[HEADCOUNT_JSON:([\s\S]*?)\]$/;

type HeadcountCategory = "adult_males" | "adult_females" | "male_children" | "female_children";

interface ZoneRecord {
  id?: string;
  zone_name: string;
  adult_males: number;
  adult_females: number;
  male_children: number;
  female_children: number;
  is_finalized: boolean;
  finalized_at: string | null;
  updated_by_name: string | null;
  updated_at: string;
  version: number;
}

function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createAdminClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isMissingTableError(err: { message?: string; code?: string } | null | undefined) {
  if (!err) return false;
  return (
    err.code === "42P01" ||
    /relation .*attendance_headcounts.* does not exist/i.test(err.message || "") ||
    /could not find the table/i.test(err.message || "")
  );
}

function sanitizeCount(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 1_000_000);
}

function summarizeZones(zones: ZoneRecord[]) {
  const totals = {
    adult_males: 0,
    adult_females: 0,
    male_children: 0,
    female_children: 0,
    total: 0,
  };
  let isFinalized = false;
  let finalizedAt: string | null = null;

  for (const z of zones) {
    const am = sanitizeCount(z.adult_males);
    const af = sanitizeCount(z.adult_females);
    const mc = sanitizeCount(z.male_children);
    const fc = sanitizeCount(z.female_children);
    totals.adult_males += am;
    totals.adult_females += af;
    totals.male_children += mc;
    totals.female_children += fc;
    if (z.is_finalized) {
      isFinalized = true;
      if (!finalizedAt || (z.finalized_at && z.finalized_at > finalizedAt)) {
        finalizedAt = z.finalized_at;
      }
    }
  }

  totals.total =
    totals.adult_males +
    totals.adult_females +
    totals.male_children +
    totals.female_children;

  return { totals, isFinalized, finalizedAt };
}

function parseFallbackFromEventDescription(description: string | null | undefined): {
  cleanDescription: string;
  zones: ZoneRecord[];
} {
  const raw = String(description || "");
  const match = raw.match(HEADCOUNT_MARKER_RE);
  if (!match) {
    return { cleanDescription: raw, zones: [] };
  }
  const cleanDescription = raw.replace(HEADCOUNT_MARKER_RE, "").trimEnd();
  try {
    const parsed = JSON.parse(match[1]);
    if (Array.isArray(parsed?.zones)) {
      return { cleanDescription, zones: parsed.zones };
    }
  } catch {
    // ignore malformed marker
  }
  return { cleanDescription, zones: [] };
}

async function resolveUserName(db: any, userId: string, fallbackEmail?: string | null): Promise<string> {
  try {
    const { data } = await db.from("profiles").select("full_name").eq("id", userId).maybeSingle();
    if (data?.full_name) return String(data.full_name);
  } catch {
    // ignore
  }
  return fallbackEmail ? fallbackEmail.split("@")[0] : "Usher";
}

export async function GET(request: Request) {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, ["attendance", "reports", "events"]);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const eventId = (searchParams.get("eventId") || "").trim();
  if (!UUID_RE.test(eventId)) {
    return NextResponse.json(
      { success: false, error: "A valid service event UUID is required." },
      { status: 400 }
    );
  }

  const db = getAdminSupabase() || context.supabase;

  const { data: rows, error } = await db
    .from("attendance_headcounts")
    .select("*")
    .eq("church_id", context.churchId)
    .eq("event_id", eventId)
    .order("zone_name", { ascending: true });

  if (!error) {
    const zones: ZoneRecord[] = (rows || []).map((r: any) => ({
      id: r.id,
      zone_name: r.zone_name || "Main Sanctuary",
      adult_males: sanitizeCount(r.adult_males),
      adult_females: sanitizeCount(r.adult_females),
      male_children: sanitizeCount(r.male_children),
      female_children: sanitizeCount(r.female_children),
      is_finalized: Boolean(r.is_finalized),
      finalized_at: r.finalized_at || null,
      updated_by_name: r.updated_by_name || null,
      updated_at: r.updated_at || r.created_at,
      version: Number(r.version || 1),
    }));
    const summary = summarizeZones(zones);
    return NextResponse.json({
      success: true,
      eventId,
      zones,
      ...summary,
    });
  }

  if (!isMissingTableError(error)) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  // Fallback when attendance_headcounts table migration has not been run yet
  const { data: eventRow, error: eventErr } = await db
    .from("events")
    .select("id,description")
    .eq("id", eventId)
    .eq("church_id", context.churchId)
    .maybeSingle();

  if (eventErr || !eventRow) {
    return NextResponse.json(
      { success: false, error: eventErr?.message || "Service event not found." },
      { status: eventErr ? 500 : 404 }
    );
  }

  const { zones } = parseFallbackFromEventDescription(eventRow.description);
  const summary = summarizeZones(zones);
  return NextResponse.json({
    success: true,
    eventId,
    zones,
    ...summary,
    fallbackStorage: true,
  });
}

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "attendance");
    if (denied) return denied;

    const body = await request.json();
    const eventId = String(body.eventId || body.event_id || "").trim();
    const action = String(body.action || "delta");
    const zoneName = String(body.zoneName || body.zone_name || "Main Sanctuary").trim().slice(0, 60) || "Main Sanctuary";

    if (!UUID_RE.test(eventId)) {
      return NextResponse.json(
        { success: false, error: "A valid service event UUID is required." },
        { status: 400 }
      );
    }

    const db = getAdminSupabase() || context.supabase;
    const { data: eventRow, error: eventCheckErr } = await db
      .from("events")
      .select("id,title,description")
      .eq("id", eventId)
      .eq("church_id", context.churchId)
      .maybeSingle();

    if (eventCheckErr || !eventRow) {
      return NextResponse.json(
        { success: false, error: eventCheckErr?.message || "Service session not found." },
        { status: eventCheckErr ? 500 : 404 }
      );
    }

    const actorName = await resolveUserName(db, context.user.id, context.user.email);
    const nowIso = new Date().toISOString();

    // Check primary table first
    const { data: existingZones, error: tableCheckErr } = await db
      .from("attendance_headcounts")
      .select("*")
      .eq("church_id", context.churchId)
      .eq("event_id", eventId);

    if (!tableCheckErr) {
      const anyFinalized = (existingZones || []).some((z: any) => z.is_finalized);
      if (anyFinalized && (action === "delta" || action === "set")) {
        return NextResponse.json(
          {
            success: false,
            error: "This attendance count has been finalised. Ask leadership/admin to reopen it before editing.",
          },
          { status: 409 }
        );
      }

      if (action === "reopen") {
        if (!isLeadershipRoleName(context.profile?.role)) {
          return NextResponse.json(
            { success: false, error: "Only Pastor or Admin can reopen a finalised attendance session." },
            { status: 403 }
          );
        }
        await db
          .from("attendance_headcounts")
          .update({ is_finalized: false, finalized_at: null, updated_at: nowIso })
          .eq("church_id", context.churchId)
          .eq("event_id", eventId);
      } else if (action === "finalize") {
        if ((existingZones || []).length === 0) {
          await db.from("attendance_headcounts").insert({
            church_id: context.churchId,
            event_id: eventId,
            zone_name: zoneName,
            adult_males: 0,
            adult_females: 0,
            male_children: 0,
            female_children: 0,
            is_finalized: true,
            finalized_at: nowIso,
            finalized_by: context.user.id,
            updated_by: context.user.id,
            updated_by_name: actorName,
            updated_at: nowIso,
          });
        } else {
          await db
            .from("attendance_headcounts")
            .update({
              is_finalized: true,
              finalized_at: nowIso,
              finalized_by: context.user.id,
              updated_by: context.user.id,
              updated_by_name: actorName,
              updated_at: nowIso,
            })
            .eq("church_id", context.churchId)
            .eq("event_id", eventId);
        }
      } else if (action === "set") {
        const current = (existingZones || []).find((z: any) => z.zone_name === zoneName);
        const am = body.adult_males !== undefined ? sanitizeCount(body.adult_males) : current?.adult_males || 0;
        const af = body.adult_females !== undefined ? sanitizeCount(body.adult_females) : current?.adult_females || 0;
        const mc = body.male_children !== undefined ? sanitizeCount(body.male_children) : current?.male_children || 0;
        const fc = body.female_children !== undefined ? sanitizeCount(body.female_children) : current?.female_children || 0;

        const { error: upsertErr } = await db
          .from("attendance_headcounts")
          .upsert(
            {
              church_id: context.churchId,
              event_id: eventId,
              zone_name: zoneName,
              adult_males: am,
              adult_females: af,
              male_children: mc,
              female_children: fc,
              updated_by: context.user.id,
              updated_by_name: actorName,
              version: (current?.version || 0) + 1,
              updated_at: nowIso,
            },
            { onConflict: "church_id,event_id,zone_name" }
          );

        if (upsertErr) {
          return NextResponse.json({ success: false, error: upsertErr.message }, { status: 500 });
        }
      } else if (action === "delta") {
        const category = String(body.category || "") as HeadcountCategory;
        const delta = Math.trunc(Number(body.delta || 0));
        const validCats: HeadcountCategory[] = [
          "adult_males",
          "adult_females",
          "male_children",
          "female_children",
        ];
        if (!validCats.includes(category) || delta === 0 || !Number.isFinite(delta)) {
          return NextResponse.json({ success: false, error: "Invalid category or delta." }, { status: 400 });
        }

        const deltas = {
          p_adult_males_delta: category === "adult_males" ? delta : 0,
          p_adult_females_delta: category === "adult_females" ? delta : 0,
          p_male_children_delta: category === "male_children" ? delta : 0,
          p_female_children_delta: category === "female_children" ? delta : 0,
        };

        // Try concurrency-safe Postgres atomic increment RPC first
        const rpcResult = await db.rpc("adjust_attendance_headcount", {
          p_church_id: context.churchId,
          p_event_id: eventId,
          p_zone_name: zoneName,
          ...deltas,
          p_user_id: context.user.id,
          p_user_name: actorName,
        });

        if (rpcResult.error) {
          // Optimistic version CAS retry loop fallback
          let updatedOk = false;
          for (let attempt = 0; attempt < 5; attempt++) {
            const { data: cur } = await db
              .from("attendance_headcounts")
              .select("*")
              .eq("church_id", context.churchId)
              .eq("event_id", eventId)
              .eq("zone_name", zoneName)
              .maybeSingle();

            if (!cur) {
              const ins = await db.from("attendance_headcounts").insert({
                church_id: context.churchId,
                event_id: eventId,
                zone_name: zoneName,
                adult_males: Math.max(0, deltas.p_adult_males_delta),
                adult_females: Math.max(0, deltas.p_adult_females_delta),
                male_children: Math.max(0, deltas.p_male_children_delta),
                female_children: Math.max(0, deltas.p_female_children_delta),
                updated_by: context.user.id,
                updated_by_name: actorName,
                version: 1,
                updated_at: nowIso,
              });
              if (!ins.error) {
                updatedOk = true;
                break;
              }
            } else {
              const nextVal = Math.max(0, sanitizeCount(cur[category]) + delta);
              const upd = await db
                .from("attendance_headcounts")
                .update({
                  [category]: nextVal,
                  updated_by: context.user.id,
                  updated_by_name: actorName,
                  version: Number(cur.version || 1) + 1,
                  updated_at: nowIso,
                })
                .eq("id", cur.id)
                .eq("version", cur.version || 1)
                .select("id");
              if (!upd.error && upd.data && upd.data.length > 0) {
                updatedOk = true;
                break;
              }
            }
          }
          if (!updatedOk) {
            return NextResponse.json(
              { success: false, error: "Could not apply concurrent headcount update. Please retry." },
              { status: 409 }
            );
          }
        }
      } else {
        return NextResponse.json({ success: false, error: "Unsupported headcount action." }, { status: 400 });
      }

      const { data: refreshed } = await db
        .from("attendance_headcounts")
        .select("*")
        .eq("church_id", context.churchId)
        .eq("event_id", eventId)
        .order("zone_name", { ascending: true });

      const zones: ZoneRecord[] = (refreshed || []).map((r: any) => ({
        id: r.id,
        zone_name: r.zone_name || "Main Sanctuary",
        adult_males: sanitizeCount(r.adult_males),
        adult_females: sanitizeCount(r.adult_females),
        male_children: sanitizeCount(r.male_children),
        female_children: sanitizeCount(r.female_children),
        is_finalized: Boolean(r.is_finalized),
        finalized_at: r.finalized_at || null,
        updated_by_name: r.updated_by_name || null,
        updated_at: r.updated_at || r.created_at,
        version: Number(r.version || 1),
      }));
      const summary = summarizeZones(zones);

      if (action === "finalize") {
        try {
          await db.from("notifications").insert({
            church_id: context.churchId,
            title: `Attendance finalised: ${eventRow.title}`,
            message: `Final headcount: ${summary.totals.total} (${summary.totals.adult_males}M, ${summary.totals.adult_females}F, ${summary.totals.male_children} Boys, ${summary.totals.female_children} Girls).`,
            notification_type: "attendance",
            is_read: false,
          });
        } catch {
          // ignore notification failure
        }
      }

      return NextResponse.json({
        success: true,
        eventId,
        zones,
        ...summary,
      });
    }

    if (!isMissingTableError(tableCheckErr)) {
      return NextResponse.json({ success: false, error: tableCheckErr.message }, { status: 500 });
    }

    // Fallback persistence on events.description if attendance_headcounts table hasn't been created yet
    const { cleanDescription, zones } = parseFallbackFromEventDescription(eventRow.description);
    const anyFinalized = zones.some((z) => z.is_finalized);
    if (anyFinalized && (action === "delta" || action === "set")) {
      return NextResponse.json(
        {
          success: false,
          error: "This attendance count has been finalised. Ask leadership/admin to reopen it before editing.",
        },
        { status: 409 }
      );
    }

    let nextZones = [...zones];
    const idx = nextZones.findIndex((z) => z.zone_name === zoneName);
    const existingZone: ZoneRecord =
      idx >= 0
        ? { ...nextZones[idx] }
        : {
            zone_name: zoneName,
            adult_males: 0,
            adult_females: 0,
            male_children: 0,
            female_children: 0,
            is_finalized: false,
            finalized_at: null,
            updated_by_name: actorName,
            updated_at: nowIso,
            version: 0,
          };

    if (action === "reopen") {
      if (!isLeadershipRoleName(context.profile?.role)) {
        return NextResponse.json(
          { success: false, error: "Only Pastor or Admin can reopen a finalised attendance session." },
          { status: 403 }
        );
      }
      nextZones = nextZones.map((z) => ({ ...z, is_finalized: false, finalized_at: null, updated_at: nowIso }));
    } else if (action === "finalize") {
      if (nextZones.length === 0) nextZones.push(existingZone);
      nextZones = nextZones.map((z) => ({
        ...z,
        is_finalized: true,
        finalized_at: nowIso,
        updated_by_name: actorName,
        updated_at: nowIso,
      }));
    } else if (action === "set") {
      existingZone.adult_males = body.adult_males !== undefined ? sanitizeCount(body.adult_males) : existingZone.adult_males;
      existingZone.adult_females = body.adult_females !== undefined ? sanitizeCount(body.adult_females) : existingZone.adult_females;
      existingZone.male_children = body.male_children !== undefined ? sanitizeCount(body.male_children) : existingZone.male_children;
      existingZone.female_children = body.female_children !== undefined ? sanitizeCount(body.female_children) : existingZone.female_children;
      existingZone.updated_by_name = actorName;
      existingZone.updated_at = nowIso;
      existingZone.version += 1;
      if (idx >= 0) nextZones[idx] = existingZone;
      else nextZones.push(existingZone);
    } else if (action === "delta") {
      const category = String(body.category || "") as HeadcountCategory;
      const delta = Math.trunc(Number(body.delta || 0));
      if (!["adult_males", "adult_females", "male_children", "female_children"].includes(category) || delta === 0) {
        return NextResponse.json({ success: false, error: "Invalid category or delta." }, { status: 400 });
      }
      existingZone[category] = Math.max(0, existingZone[category] + delta);
      existingZone.updated_by_name = actorName;
      existingZone.updated_at = nowIso;
      existingZone.version += 1;
      if (idx >= 0) nextZones[idx] = existingZone;
      else nextZones.push(existingZone);
    }

    const encodedDescription = `${cleanDescription ? `${cleanDescription}\n` : ""}[HEADCOUNT_JSON:${JSON.stringify({
      zones: nextZones,
    })}]`;
    const { error: saveErr } = await db
      .from("events")
      .update({ description: encodedDescription })
      .eq("id", eventId)
      .eq("church_id", context.churchId);

    if (saveErr) {
      return NextResponse.json({ success: false, error: saveErr.message }, { status: 500 });
    }

    const summary = summarizeZones(nextZones);
    return NextResponse.json({
      success: true,
      eventId,
      zones: nextZones,
      ...summary,
      fallbackStorage: true,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to update headcount." },
      { status: 500 }
    );
  }
}
