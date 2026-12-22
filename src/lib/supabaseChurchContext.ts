import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { isAdminRoleName, isLeadershipRoleName, resolveAllowedViews } from "@/lib/rbac";

export function getAdminSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createAdminClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function createChurchNotification(
  fallbackDb: any,
  params: {
    churchId: string;
    title: string;
    message?: string | null;
    notificationType?: string;
  }
) {
  const db = getAdminSupabaseClient() || fallbackDb;
  if (!db || !params.churchId || !params.title) return;

  const basePayload = {
    church_id: params.churchId,
    title: params.title,
    message: params.message || null,
    notification_type: params.notificationType || "general",
    is_read: false,
  };

  let { error } = await db.from("notifications").insert(basePayload);
  if (error) {
    const retry1 = await db.from("notifications").insert({
      church_id: params.churchId,
      title: params.title,
      message: params.message || null,
      notification_type: "general",
      is_read: false,
    });
    error = retry1.error;
  }
  if (error) {
    await db.from("notifications").insert({
      church_id: params.churchId,
      title: params.title,
      is_read: false,
    });
  }
}

export interface ChurchProfileRecord {
  id: string;
  church_id: string | null;
  role: string | null;
  role_label?: string | null;
  allowed_views?: string[] | null;
  onboarding_completed: boolean | null;
}

export interface ChurchContextResult {
  supabase: ReturnType<typeof createClient>;
  user: any;
  profile: ChurchProfileRecord | null;
  churchId: string | null;
  allowedViews: string[];
  error: string | null;
}

export async function getChurchContext(): Promise<ChurchContextResult> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return {
      supabase,
      user: null,
      profile: null,
      churchId: null,
      allowedViews: [],
      error: "Unauthorized",
    };
  }

  let { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id,church_id,role,role_label,allowed_views,onboarding_completed")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError && /role_label|allowed_views/i.test(profileError.message)) {
    const fallback = await supabase
      .from("profiles")
      .select("id,church_id,role,onboarding_completed")
      .eq("id", authData.user.id)
      .maybeSingle();
    profile = fallback.data
      ? { ...fallback.data, role_label: null, allowed_views: null }
      : null;
    profileError = fallback.error;
  }

  if (profileError || !profile?.church_id) {
    return {
      supabase,
      user: authData.user,
      profile: (profile as ChurchProfileRecord) || null,
      churchId: null,
      allowedViews: [],
      error: "Church profile not found",
    };
  }

  const typedProfile = profile as ChurchProfileRecord;
  const allowedViews = resolveAllowedViews(
    typedProfile.role,
    typedProfile.role_label,
    typedProfile.allowed_views
  );

  return {
    supabase,
    user: authData.user,
    profile: typedProfile,
    churchId: typedProfile.church_id as string,
    allowedViews,
    error: null,
  };
}

export function checkModuleAccess(
  context: ChurchContextResult,
  requiredModules: string | string[],
  options?: { adminOnly?: boolean; leadershipOnly?: boolean }
): NextResponse | null {
  if (!context.user || !context.churchId || !context.profile) {
    return NextResponse.json(
      { success: false, error: context.error || "Unauthorized" },
      { status: context.error === "Unauthorized" ? 401 : 400 }
    );
  }

  if (options?.adminOnly && !isAdminRoleName(context.profile.role)) {
    return NextResponse.json(
      { success: false, error: "Forbidden: Administrator access required" },
      { status: 403 }
    );
  }

  if (options?.leadershipOnly && !isLeadershipRoleName(context.profile.role)) {
    return NextResponse.json(
      { success: false, error: "Forbidden: Pastor or Administrator access required" },
      { status: 403 }
    );
  }

  if (isAdminRoleName(context.profile.role)) {
    return null;
  }

  const requiredList = Array.isArray(requiredModules) ? requiredModules : [requiredModules];
  const hasModule = requiredList.some((mod) => context.allowedViews.includes(mod));

  if (!hasModule) {
    return NextResponse.json(
      {
        success: false,
        error: `Forbidden: Your role does not have access to ${requiredList.join(" or ")}.`,
      },
      { status: 403 }
    );
  }

  return null;
}
