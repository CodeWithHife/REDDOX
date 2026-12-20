import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INVITE_TOKEN_RE = /^inv-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createAdminClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getAnonSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return null;
  return createAdminClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function normalizeProfileRole(role: string): "admin" | "pastor" | "usher" | "finance" | "media" {
  const lower = (role || "").trim().toLowerCase();
  if (lower === "admin" || lower === "administrator" || lower === "general admin" || lower === "primary admin") {
    return "admin";
  }
  if (lower.includes("pastor")) return "pastor";
  if (lower.includes("finan") || lower.includes("treas") || lower.includes("account")) return "finance";
  if (lower.includes("media") || lower.includes("sound") || lower.includes("sermon")) return "media";
  return "usher";
}

async function upsertProfileWithFallback(
  db: any,
  payload: {
    id: string;
    full_name: string;
    phone: string | null;
    church_id: string;
    role: string;
    role_label: string;
    email: string | null;
    allowed_views: string[];
    onboarding_completed: boolean;
  }
) {
  let result = await db
    .from("profiles")
    .upsert(payload)
    .select("id,full_name,phone,role,church_id,onboarding_completed")
    .single();

  if (result.error && /role_label|allowed_views|email/i.test(result.error.message)) {
    const { role_label: _rl, allowed_views: _av, email: _em, ...corePayload } = payload;
    result = await db
      .from("profiles")
      .upsert(corePayload)
      .select("id,full_name,phone,role,church_id,onboarding_completed")
      .single();
  }

  return result;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const inviteId = searchParams.get("inviteId")?.trim();

  // Public invite lookup so invited staff opening WhatsApp link on any device get authoritative invite metadata
  if (inviteId) {
    const adminSupabase = getAdminSupabase();
    if (!adminSupabase) {
      return NextResponse.json(
        { success: false, error: "SUPABASE_SERVICE_ROLE_KEY is required to look up staff invites." },
        { status: 500 }
      );
    }

    const { data: invite, error } = await adminSupabase
      .from("staff_invites")
      .select("*")
      .eq("invite_code", inviteId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    if (!invite || invite.status === "Revoked") {
      return NextResponse.json(
        { success: false, error: "This staff invite is invalid or has been revoked." },
        { status: 404 }
      );
    }
    if (invite.status === "Active" || invite.accepted_user_id) {
      return NextResponse.json(
        {
          success: false,
          error: "This invitation has already been used. Please sign in normally at /auth#signin.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      invite: {
        inviteId: invite.invite_code,
        name: invite.full_name,
        email: invite.email || "",
        phone: invite.phone || "",
        role: invite.role,
        churchName: invite.church_name || "Church Workspace",
        allowedViews: Array.isArray(invite.allowed_views) ? invite.allowed_views : [],
        status: invite.status,
        existingAccount: false,
      },
    });
  }

  const context = await getChurchContext();
  const denied = checkModuleAccess(context, "staff", { adminOnly: true });
  if (denied) return denied;

  const db = getAdminSupabase() || context.supabase;

  const { data: profilesData, error: profilesError } = await db
    .from("profiles")
    .select("*")
    .eq("church_id", context.churchId);

  if (profilesError) {
    return NextResponse.json({ success: false, error: profilesError.message }, { status: 500 });
  }

  const { data: invitesData } = await db
    .from("staff_invites")
    .select("*")
    .eq("church_id", context.churchId)
    .neq("status", "Revoked")
    .order("created_at", { ascending: false });

  const invitesByUserId = new Map<string, any>();
  const pendingInvites: any[] = [];
  for (const inv of invitesData || []) {
    if (inv.accepted_user_id) {
      invitesByUserId.set(inv.accepted_user_id, inv);
    } else {
      pendingInvites.push(inv);
    }
  }

  const profileRecords = (profilesData || []).map((profile: any) => {
    const matchedInvite = invitesByUserId.get(profile.id);
    return {
      id: profile.id,
      inviteId: matchedInvite?.invite_code || undefined,
      n: profile.full_name || "Team Member",
      e: profile.email || matchedInvite?.email || "",
      ph: profile.phone || matchedInvite?.phone || "",
      r: profile.role_label || matchedInvite?.role || profile.role || "usher",
      s: profile.onboarding_completed ? "Active" : "Invited",
      isSelf: profile.id === context.user!.id,
      allowedViews: Array.isArray(profile.allowed_views) && profile.allowed_views.length > 0
        ? profile.allowed_views
        : Array.isArray(matchedInvite?.allowed_views)
          ? matchedInvite.allowed_views
          : [],
      inviteUrl: matchedInvite?.invite_url || "",
    };
  });

  const inviteRecords = pendingInvites.map((inv: any) => ({
    id: inv.id,
    inviteId: inv.invite_code,
    n: inv.full_name || "Team Member",
    e: inv.email || "",
    ph: inv.phone || "",
    r: inv.role || "Usher",
    s: inv.status || "Invited",
    isSelf: false,
    allowedViews: Array.isArray(inv.allowed_views) ? inv.allowed_views : [],
    inviteUrl: inv.invite_url || "",
  }));

  return NextResponse.json({
    success: true,
    records: [...profileRecords, ...inviteRecords],
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body.action || "invite");

    if (action === "invite") {
      const context = await getChurchContext();
      const denied = checkModuleAccess(context, "staff", { adminOnly: true });
      if (denied) return denied;

      const rawInviteId = String(body.inviteId || "").trim();
      const inviteCode = INVITE_TOKEN_RE.test(rawInviteId)
        ? rawInviteId
        : `inv-${randomUUID()}`;
      const fullName = String(body.name || body.n || "").trim() || "Team Member";
      const email = body.email ? String(body.email).trim().toLowerCase() : null;
      const phone = body.phone ? String(body.phone).trim() : null;
      const role = String(body.role || "Usher").trim();
      const allowedViews = Array.isArray(body.allowedViews)
        ? body.allowedViews.map((v: unknown) => String(v))
        : [];
      const inviteUrl = body.inviteUrl ? String(body.inviteUrl) : null;
      const churchName = body.churchName ? String(body.churchName).trim() : null;

      const db = getAdminSupabase() || context.supabase;
      const { data: invite, error } = await db
        .from("staff_invites")
        .upsert(
          {
            invite_code: inviteCode,
            church_id: context.churchId!,
            church_name: churchName,
            full_name: fullName,
            email,
            phone,
            role,
            allowed_views: allowedViews,
            invite_url: inviteUrl,
            status: "Invited",
            invited_by: context.user.id,
          },
          { onConflict: "invite_code" }
        )
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      try {
        await db.from("notifications").insert({
          church_id: context.churchId,
          title: `Staff invite sent: ${fullName}`,
          message: `${fullName} was invited as ${role}.`,
          notification_type: "staff",
          is_read: false,
        });
      } catch {
        // non-blocking
      }

      return NextResponse.json({
        success: true,
        record: {
          id: invite.id,
          inviteId: invite.invite_code,
          n: invite.full_name,
          e: invite.email || "",
          ph: invite.phone || "",
          r: invite.role,
          s: invite.status,
          allowedViews: invite.allowed_views || [],
          inviteUrl: invite.invite_url || "",
        },
      });
    }

    if (action === "activate") {
      const adminSupabase = getAdminSupabase();
      if (!adminSupabase) {
        return NextResponse.json(
          {
            success: false,
            error: "Server missing SUPABASE_SERVICE_ROLE_KEY. Please configure it in .env.local / Vercel.",
          },
          { status: 500 }
        );
      }

      const inviteId = String(body.inviteId || "").trim();
      const mode = body.mode === "signin" ? "signin" : "signup";
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const phone = body.phone ? String(body.phone).trim() : null;
      const password = String(body.password || "");

      if (!inviteId) {
        return NextResponse.json({ success: false, error: "Invite identifier is required." }, { status: 400 });
      }
      if (!email || !email.includes("@")) {
        return NextResponse.json({ success: false, error: "A valid email address is required." }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json({ success: false, error: "Password must be at least 6 characters." }, { status: 400 });
      }

      const { data: invite, error: inviteError } = await adminSupabase
        .from("staff_invites")
        .select("*")
        .eq("invite_code", inviteId)
        .maybeSingle();

      if (inviteError) {
        return NextResponse.json({ success: false, error: inviteError.message }, { status: 500 });
      }
      if (!invite) {
        return NextResponse.json(
          { success: false, error: "Invite not found. Ask your church administrator to send a fresh invite link." },
          { status: 404 }
        );
      }
      if (invite.status === "Revoked") {
        return NextResponse.json(
          { success: false, error: "This staff invite has been revoked by the administrator." },
          { status: 403 }
        );
      }
      if (invite.status === "Active" || invite.accepted_user_id) {
        return NextResponse.json(
          {
            success: false,
            error: "This invitation has already been used. Please sign in normally or ask your administrator for a new invite.",
          },
          { status: 409 }
        );
      }
      if (invite.email && email !== String(invite.email).trim().toLowerCase()) {
        return NextResponse.json(
          {
            success: false,
            error: "This invitation was issued for a different email address. Use the invited email to activate.",
          },
          { status: 403 }
        );
      }

      const churchId = invite.church_id as string;
      const resolvedRoleLabel = invite.role || "Usher";
      const canonicalRole = normalizeProfileRole(resolvedRoleLabel);
      const resolvedViews = Array.isArray(invite.allowed_views) && invite.allowed_views.length > 0
        ? invite.allowed_views
        : [];
      const resolvedName = name || invite.full_name || email.split("@")[0];

      let authUserId = "";

      if (mode === "signin") {
        const anonSupabase = getAnonSupabase();
        if (!anonSupabase) {
          return NextResponse.json({ success: false, error: "Supabase auth client is not configured." }, { status: 500 });
        }
        const { data: signInData, error: signInError } = await anonSupabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError || !signInData.user) {
          return NextResponse.json(
            { success: false, error: "Invalid email or password for existing account." },
            { status: 401 }
          );
        }
        authUserId = signInData.user.id;

        const { data: existingProfile } = await adminSupabase
          .from("profiles")
          .select("church_id")
          .eq("id", authUserId)
          .maybeSingle();

        if (existingProfile?.church_id && existingProfile.church_id !== churchId) {
          return NextResponse.json(
            {
              success: false,
              error: "This account already belongs to another church workspace. Create a separate account for this invite.",
            },
            { status: 409 }
          );
        }
      } else {
        const { data: created, error: createError } = await adminSupabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: resolvedName,
            phone: phone || "",
            church_name: invite.church_name || body.churchName || "",
            role: resolvedRoleLabel,
          },
        });

        if (createError || !created.user) {
          const msg = createError?.message || "Could not create staff user.";
          if (/already|registered|exists/i.test(msg)) {
            return NextResponse.json(
              {
                success: false,
                error: "An account with this email already exists. Switch to 'Already Registered? Sign In' to accept this invite.",
              },
              { status: 409 }
            );
          }
          return NextResponse.json({ success: false, error: msg }, { status: 500 });
        }
        authUserId = created.user.id;
      }

      const { error: profileError } = await upsertProfileWithFallback(adminSupabase, {
        id: authUserId,
        full_name: resolvedName,
        phone: phone || invite.phone || null,
        church_id: churchId,
        role: canonicalRole,
        role_label: resolvedRoleLabel,
        email,
        allowed_views: resolvedViews,
        onboarding_completed: true,
      });

      if (profileError) {
        return NextResponse.json({ success: false, error: profileError.message }, { status: 500 });
      }

      await adminSupabase
        .from("staff_invites")
        .update({
          status: "Active",
          accepted_user_id: authUserId,
          accepted_at: new Date().toISOString(),
          full_name: resolvedName,
          email,
          phone: phone || invite.phone || null,
        })
        .eq("id", invite.id);

      await adminSupabase.from("notifications").insert({
        church_id: churchId,
        title: `Staff joined: ${resolvedName}`,
        message: `${resolvedName} accepted the ${resolvedRoleLabel} invite and activated their workspace.`,
        notification_type: "staff",
        is_read: false,
      });

      return NextResponse.json({
        success: true,
        record: {
          id: authUserId,
          inviteId: invite.invite_code,
          n: resolvedName,
          e: email,
          ph: phone || invite.phone || "",
          r: resolvedRoleLabel,
          s: "Active",
          churchId,
          churchName: invite.church_name || body.churchName || "",
          allowedViews: resolvedViews,
        },
      });
    }

    return NextResponse.json({ success: false, error: "Unsupported staff action" }, { status: 400 });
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
    const denied = checkModuleAccess(context, "staff", { adminOnly: true });
    if (denied) return denied;

    const body = await request.json();
    const id = String(body.id || "").trim();
    const inviteId = body.inviteId ? String(body.inviteId).trim() : "";
    const displayRole = String(body.role || "").trim();
    const canonicalRole = normalizeProfileRole(displayRole);
    const allowedViews = Array.isArray(body.allowedViews) ? body.allowedViews : undefined;

    if ((!id && !inviteId) || !displayRole) {
      return NextResponse.json({ success: false, error: "A valid staff id and role are required" }, { status: 400 });
    }

    const db = getAdminSupabase() || context.supabase;

    if (id && UUID_RE.test(id)) {
      const updates: Record<string, unknown> = {
        role: canonicalRole,
        role_label: displayRole,
      };
      if (allowedViews) updates.allowed_views = allowedViews;

      let result = await db
        .from("profiles")
        .update(updates)
        .eq("id", id)
        .eq("church_id", context.churchId)
        .select("id,full_name,phone,role,onboarding_completed")
        .maybeSingle();

      if (result.error && /role_label|allowed_views/i.test(result.error.message)) {
        result = await db
          .from("profiles")
          .update({ role: canonicalRole })
          .eq("id", id)
          .eq("church_id", context.churchId)
          .select("id,full_name,phone,role,onboarding_completed")
          .maybeSingle();
      }

      if (result.error) {
        return NextResponse.json({ success: false, error: result.error.message }, { status: 500 });
      }

      if (result.data) {
        try {
          await db.from("notifications").insert({
            church_id: context.churchId,
            title: `Staff role updated: ${result.data.full_name || "Team Member"}`,
            message: `The staff role was changed to ${displayRole}.`,
            notification_type: "staff",
            is_read: false,
          });
        } catch {
          // non-blocking
        }

        return NextResponse.json({
          success: true,
          record: {
            id: result.data.id,
            n: result.data.full_name || "Team Member",
            ph: result.data.phone || "",
            r: displayRole,
            s: result.data.onboarding_completed ? "Active" : "Invited",
            allowedViews: allowedViews || [],
          },
        });
      }
    }

    const inviteFilterField = inviteId ? "invite_code" : "id";
    const inviteFilterVal = inviteId || id;
    const inviteUpdates: Record<string, unknown> = { role: displayRole };
    if (allowedViews) inviteUpdates.allowed_views = allowedViews;

    const { data: updatedInvite, error: inviteErr } = await db
      .from("staff_invites")
      .update(inviteUpdates)
      .eq(inviteFilterField, inviteFilterVal)
      .eq("church_id", context.churchId)
      .select("*")
      .single();

    if (inviteErr) {
      return NextResponse.json({ success: false, error: inviteErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      record: {
        id: updatedInvite.id,
        inviteId: updatedInvite.invite_code,
        n: updatedInvite.full_name,
        e: updatedInvite.email || "",
        ph: updatedInvite.phone || "",
        r: updatedInvite.role,
        s: updatedInvite.status,
        allowedViews: updatedInvite.allowed_views || [],
        inviteUrl: updatedInvite.invite_url || "",
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, "staff", { adminOnly: true });
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() || "";
  const inviteId = searchParams.get("inviteId")?.trim() || "";

  if (!id && !inviteId) {
    return NextResponse.json({ success: false, error: "Staff id or inviteId is required" }, { status: 400 });
  }

  if (id && id === context.user.id) {
    return NextResponse.json({ success: false, error: "You cannot revoke your own primary admin account" }, { status: 400 });
  }

  const db = getAdminSupabase() || context.supabase;

  if (inviteId) {
    await db
      .from("staff_invites")
      .update({ status: "Revoked" })
      .eq("invite_code", inviteId)
      .eq("church_id", context.churchId);
  }

  if (id && UUID_RE.test(id)) {
    await db
      .from("profiles")
      .update({ church_id: null, onboarding_completed: false })
      .eq("id", id)
      .eq("church_id", context.churchId);

    await db
      .from("staff_invites")
      .update({ status: "Revoked" })
      .eq("church_id", context.churchId)
      .or(`id.eq.${id},accepted_user_id.eq.${id}`);
  }

  return NextResponse.json({ success: true });
}
