import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";

export async function GET() {
  const context = await getChurchContext();
  if (!context.user || !context.churchId) {
    return NextResponse.json({ success: false, error: context.error }, { status: context.error === "Unauthorized" ? 401 : 400 });
  }

  const { data, error } = await context.supabase
    .from("profiles")
    .select("id,full_name,phone,role,church_id,onboarding_completed,created_at")
    .eq("church_id", context.churchId);

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  const records = (data || []).map((profile: any) => ({
    id: profile.id,
    n: profile.full_name || "Team Member",
    e: "",
    ph: profile.phone || "",
    r: profile.role || "usher",
    s: profile.onboarding_completed ? "Active" : "Invited",
    isSelf: profile.id === context.user.id,
    allowedViews: [],
  }));

  return NextResponse.json({ success: true, records });
}

export async function PATCH(request: Request) {
  try {
    const context = await getChurchContext();
    if (!context.user || !context.churchId) {
      return NextResponse.json({ success: false, error: context.error }, { status: 401 });
    }

    if (context.profile?.role !== "admin") {
      return NextResponse.json({ success: false, error: "Only administrators can update staff roles" }, { status: 403 });
    }

    const body = await request.json();
    const id = String(body.id || "");
    const role = String(body.role || "").toLowerCase();
    const allowedRoles = ["admin", "pastor", "usher", "finance", "media"];

    if (!id || !allowedRoles.includes(role)) {
      return NextResponse.json({ success: false, error: "A valid staff id and role are required" }, { status: 400 });
    }

    const { data, error } = await context.supabase
      .from("profiles")
      .update({ role })
      .eq("id", id)
      .eq("church_id", context.churchId)
      .select("id,full_name,phone,role,onboarding_completed")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    await context.supabase.from("notifications").insert({
      church_id: context.churchId,
      title: `Staff role updated: ${data.full_name || "Team Member"}`,
      message: `The staff role was changed to ${role}.`,
      notification_type: "staff",
      is_read: false,
    });

    return NextResponse.json({
      success: true,
      record: {
        id: data.id,
        n: data.full_name || "Team Member",
        ph: data.phone || "",
        r: data.role,
        s: data.onboarding_completed ? "Active" : "Invited",
        allowedViews: [],
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}
