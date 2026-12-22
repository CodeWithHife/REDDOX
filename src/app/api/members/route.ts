import { NextResponse } from "next/server";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";

export async function GET() {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, ["members", "attendance", "finances", "reports"]);
  if (denied) return denied;

  const { data, error } = await context.supabase
    .from("members")
    .select("*")
    .eq("church_id", context.churchId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  const records = (data || []).map((member) => ({
    id: member.id,
    n: member.full_name,
    e: member.email || "—",
    ph: member.phone || "—",
    d: member.department || "General",
    j: member.joined_date ? new Date(member.joined_date).getFullYear() : new Date(member.created_at).getFullYear(),
    birthday: member.date_of_birth,
    address: member.address,
    gender: member.gender,
    status: member.status || "active",
  }));

  return NextResponse.json({ success: true, records });
}

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "members");
    if (denied) return denied;

    const body = await request.json();

    if (Array.isArray(body.members)) {
      const rows = body.members
        .map((m: any) => {
          const name = String(m.full_name || m.n || "").trim();
          if (!name) return null;
          return {
            church_id: context.churchId,
            full_name: name,
            email: m.email || (m.e && m.e !== "—" ? m.e : null),
            phone: m.phone || (m.ph && m.ph !== "—" ? m.ph : null),
            gender: m.gender || null,
            date_of_birth: m.date_of_birth || m.birthday || null,
            address: m.address || null,
            department: m.department || m.d || "General",
            status: m.status || "active",
            joined_date: m.joined_date || new Date().toISOString().slice(0, 10),
          };
        })
        .filter(Boolean);

      if (rows.length === 0) {
        return NextResponse.json({ success: false, error: "No valid members found to import" }, { status: 400 });
      }

      const { data, error } = await context.supabase
        .from("members")
        .insert(rows)
        .select("*");

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

      try {
        await context.supabase.from("notifications").insert({
          church_id: context.churchId,
          title: `Imported ${data?.length || rows.length} church members`,
          message: `${data?.length || rows.length} members were added to the church directory.`,
          notification_type: "member",
          is_read: false,
        });
      } catch {
        // non-blocking
      }

      return NextResponse.json({ success: true, records: data || [] });
    }

    const fullName = String(body.full_name || body.n || "").trim();
    if (!fullName) return NextResponse.json({ success: false, error: "Member name is required" }, { status: 400 });

    const { data, error } = await context.supabase
      .from("members")
      .insert({
        church_id: context.churchId,
        full_name: fullName,
        email: body.email || (body.e && body.e !== "—" ? body.e : null),
        phone: body.phone || (body.ph && body.ph !== "—" ? body.ph : null),
        gender: body.gender || null,
        date_of_birth: body.date_of_birth || body.birthday || null,
        address: body.address || null,
        department: body.department || body.d || "General",
        status: body.status || "active",
        joined_date: body.joined_date || new Date().toISOString().slice(0, 10),
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    try {
      await context.supabase.from("notifications").insert({
        church_id: context.churchId,
        title: `New member registered: ${fullName}`,
        message: `${fullName} was added to ${body.department || body.d || "General"} department.`,
        notification_type: "member",
        is_read: false,
      });
    } catch {
      // non-blocking
    }

    return NextResponse.json({ success: true, record: data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "members");
    if (denied) return denied;

    const body = await request.json();
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ success: false, error: "Member id is required" }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (body.full_name || body.n) updates.full_name = String(body.full_name || body.n);
    if (body.email !== undefined || body.e !== undefined) updates.email = body.email ?? body.e;
    if (body.phone !== undefined || body.ph !== undefined) updates.phone = body.phone ?? body.ph;
    if (body.department || body.d) updates.department = body.department || body.d;
    if (body.gender) updates.gender = body.gender;
    if (body.address !== undefined) updates.address = body.address;
    if (body.date_of_birth !== undefined) updates.date_of_birth = body.date_of_birth;
    if (body.status) updates.status = body.status;

    const { data, error } = await context.supabase
      .from("members")
      .update(updates)
      .eq("id", id)
      .eq("church_id", context.churchId)
      .select("*")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, record: data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, "members", { leadershipOnly: true });
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Member id is required" }, { status: 400 });

  const { error } = await context.supabase
    .from("members")
    .delete()
    .eq("id", id)
    .eq("church_id", context.churchId);

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
