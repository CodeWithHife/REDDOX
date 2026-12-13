import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret") || request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ success: false, error: "Server Supabase credentials are not configured" }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date();
  const weekEnd = new Date(now);
  const weekStart = new Date(now);
  weekStart.setUTCDate(now.getUTCDate() - 6);
  weekStart.setUTCHours(0, 0, 0, 0);
  weekEnd.setUTCHours(23, 59, 59, 999);

  const { data: churches, error: churchesError } = await supabase
    .from("churches")
    .select("id,name");
  if (churchesError) {
    return NextResponse.json({ success: false, error: churchesError.message }, { status: 500 });
  }

  const generated: Array<{ churchId: string; reportId: string }> = [];

  for (const church of churches || []) {
    const start = isoDate(weekStart);
    const end = isoDate(weekEnd);

    const [members, visitors, attendance, finances, decisions] = await Promise.all([
      supabase.from("members").select("id", { count: "exact", head: true }).eq("church_id", church.id).gte("created_at", start).lte("created_at", end),
      supabase.from("visitors").select("id,follow_up_status", { count: "exact" }).eq("church_id", church.id).gte("created_at", start).lte("created_at", end),
      supabase.from("attendance").select("id", { count: "exact", head: true }).eq("church_id", church.id).gte("checked_in_at", start).lte("checked_in_at", end),
      supabase.from("finances").select("transaction_type,amount").eq("church_id", church.id).gte("transaction_date", start).lte("transaction_date", end),
      supabase.from("church_decisions").select("status").eq("church_id", church.id).gte("created_at", start).lte("created_at", end),
    ]);

    const financeRows = finances.data || [];
    const income = financeRows.filter((row) => row.transaction_type === "income").reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const expenses = financeRows.filter((row) => row.transaction_type === "expense").reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const visitorRows = visitors.data || [];

    const reportData = {
      churchName: church.name,
      weekStart: start,
      weekEnd: end,
      newMembers: members.count || 0,
      newVisitors: visitors.count || 0,
      pendingVisitors: visitorRows.filter((row) => row.follow_up_status === "pending").length,
      attendanceCount: attendance.count || 0,
      income,
      expenses,
      net: income - expenses,
      decisionsCompleted: (decisions.data || []).filter((row) => row.status === "Completed").length,
      decisionsPending: (decisions.data || []).filter((row) => row.status !== "Completed").length,
      generatedAt: now.toISOString(),
    };

    const { data: report, error: reportError } = await supabase
      .from("weekly_reports")
      .upsert({
        church_id: church.id,
        week_start: start,
        week_end: end,
        report_data: reportData,
      }, { onConflict: "church_id,week_start" })
      .select("id")
      .single();

    if (reportError) {
      return NextResponse.json({ success: false, error: reportError.message, churchId: church.id }, { status: 500 });
    }

    generated.push({ churchId: church.id, reportId: report.id });
  }

  return NextResponse.json({ success: true, weekStart: isoDate(weekStart), weekEnd: isoDate(weekEnd), generated });
}
