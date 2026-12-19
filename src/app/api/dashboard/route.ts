import { NextResponse } from "next/server";
import { getChurchContext } from "@/lib/supabaseChurchContext";
import { isAdminRoleName } from "@/lib/rbac";

export async function GET() {
  const context = await getChurchContext();
  if (!context.user || !context.churchId || !context.profile) {
    return NextResponse.json(
      { success: false, error: context.error },
      { status: context.error === "Unauthorized" ? 401 : 400 }
    );
  }

  const canSeeFinances =
    isAdminRoleName(context.profile.role) ||
    context.allowedViews.includes("finances") ||
    context.allowedViews.includes("reports");
  const canSeeMembers =
    isAdminRoleName(context.profile.role) ||
    context.allowedViews.includes("members") ||
    context.allowedViews.includes("dashboard");
  const canSeeVisitors =
    isAdminRoleName(context.profile.role) ||
    context.allowedViews.includes("visitors") ||
    context.allowedViews.includes("attendance") ||
    context.allowedViews.includes("dashboard");

  const [church, members, visitors, events, attendance, finances] = await Promise.all([
    context.supabase.from("churches").select("id,name,city,phone,address,currency").eq("id", context.churchId).maybeSingle(),
    canSeeMembers
      ? context.supabase.from("members").select("id,full_name,created_at,status").eq("church_id", context.churchId)
      : Promise.resolve({ data: [], error: null }),
    canSeeVisitors
      ? context.supabase.from("visitors").select("id,full_name,follow_up_status,created_at").eq("church_id", context.churchId)
      : Promise.resolve({ data: [], error: null }),
    context.supabase.from("events").select("id,title,event_date").eq("church_id", context.churchId).order("event_date", { ascending: false }).limit(12),
    context.supabase.from("attendance").select("id,event_id,checked_in_at,member_id,visitor_id").eq("church_id", context.churchId),
    canSeeFinances
      ? context.supabase.from("finances").select("transaction_type,amount,transaction_date,created_at,category").eq("church_id", context.churchId)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const error = members.error || visitors.error || events.error || attendance.error || finances.error;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  const memberRows = members.data || [];
  const visitorRows = visitors.data || [];
  const eventRows = events.data || [];
  const attendanceRows = attendance.data || [];
  const financeRows = finances.data || [];

  const latestEvent = eventRows.find((event: any) => event.event_date);
  const latestAttendance = latestEvent
    ? attendanceRows.filter((record: any) => record.event_id === latestEvent.id)
    : [];

  const income = canSeeFinances
    ? financeRows
        .filter((row: any) => row.transaction_type === "income")
        .reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0)
    : 0;
  const expense = canSeeFinances
    ? financeRows
        .filter((row: any) => row.transaction_type === "expense")
        .reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0)
    : 0;

  const attendanceTrend = eventRows.slice(0, 6).reverse().map((event: any) => ({
    event: event.title,
    date: event.event_date,
    count: attendanceRows.filter((record: any) => record.event_id === event.id).length,
  }));

  const activity = [
    ...memberRows.slice(0, 5).map((member: any) => ({
      type: "member",
      title: `Member added: ${member.full_name}`,
      created_at: member.created_at,
    })),
    ...visitorRows.slice(0, 5).map((visitor: any) => ({
      type: "visitor",
      title: `Visitor: ${visitor.full_name}`,
      created_at: visitor.created_at,
    })),
    ...(canSeeFinances
      ? financeRows.slice(0, 5).map((finance: any) => ({
          type: "finance",
          title: `${finance.category}: ${Number(finance.amount || 0).toLocaleString("en-NG")}`,
          created_at: finance.created_at,
        }))
      : []),
  ]
    .sort((a: any, b: any) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    .slice(0, 8);

  return NextResponse.json({
    success: true,
    church: church.data || null,
    profile: {
      role: context.profile.role,
      roleLabel: context.profile.role_label || context.profile.role,
      allowedViews: context.allowedViews,
    },
    summary: {
      activeMembers: memberRows.filter((member: any) => member.status !== "inactive").length,
      pendingVisitors: visitorRows.filter((visitor: any) => visitor.follow_up_status === "pending").length,
      recentVisitors: visitorRows.length,
      latestAttendance: latestAttendance.length,
      membersPresent: latestAttendance.filter((record: any) => record.member_id).length,
      visitorsPresent: latestAttendance.filter((record: any) => record.visitor_id).length,
      income,
      expense,
      balance: income - expense,
    },
    attendanceTrend,
    activity,
  });
}
