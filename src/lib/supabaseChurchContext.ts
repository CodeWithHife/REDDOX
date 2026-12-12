import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export async function getChurchContext() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return { supabase, user: null, profile: null, churchId: null, error: "Unauthorized" };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id,church_id,role,onboarding_completed")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || !profile?.church_id) {
    return { supabase, user: authData.user, profile: profile || null, churchId: null, error: "Church profile not found" };
  }

  return { supabase, user: authData.user, profile, churchId: profile.church_id as string, error: null };
}
