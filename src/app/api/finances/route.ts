import { NextResponse } from "next/server";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";

export async function GET(request: Request) {
  const context = await getChurchContext();
  const denied = checkModuleAccess(context, ["finances", "reports"]);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "all";
  const category = searchParams.get("category") || "all";
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  let query = context.supabase
    .from("finances")
    .select("*, members(full_name)")
    .eq("church_id", context.churchId)
    .order("transaction_date", { ascending: false });

  if (type !== "all") query = query.eq("transaction_type", type);
  if (category !== "all") query = query.eq("category", category);
  if (from) query = query.gte("transaction_date", from);
  if (to) query = query.lte("transaction_date", to);

  const { data, error } = await query;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

  const records = data || [];
  const income = records
    .filter((record: any) => record.transaction_type === "income")
    .reduce((sum: number, record: any) => sum + Number(record.amount || 0), 0);
  const expenses = records
    .filter((record: any) => record.transaction_type === "expense")
    .reduce((sum: number, record: any) => sum + Number(record.amount || 0), 0);

  return NextResponse.json({
    success: true,
    records,
    summary: { income, expenses, balance: income - expenses },
  });
}

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "finances");
    if (denied) return denied;

    const body = await request.json();
    const amount = Number(body.amount);
    if (!amount || amount < 0) {
      return NextResponse.json({ success: false, error: "A valid amount is required" }, { status: 400 });
    }

    const rawMemberId = body.member_id ? String(body.member_id).trim() : "";
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawMemberId);

    const { data, error } = await context.supabase
      .from("finances")
      .insert({
        church_id: context.churchId,
        member_id: isUuid ? rawMemberId : null,
        transaction_type: body.transaction_type,
        category: body.category,
        amount,
        payment_method: body.payment_method,
        transaction_date: body.transaction_date || new Date().toISOString().slice(0, 10),
        notes: body.notes || null,
      })
      .select("*, members(full_name)")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    try {
      const formattedAmt = `₦${Math.round(amount).toLocaleString("en-NG")}`;
      const isExpense = body.transaction_type === "expense";
      const memberLabel = (data as any)?.members?.full_name;
      await context.supabase.from("notifications").insert({
        church_id: context.churchId,
        title: isExpense
          ? `Expense recorded: ${formattedAmt} (${body.category || "General"})`
          : `Giving recorded: ${formattedAmt} (${body.category || "Offering"})`,
        message: memberLabel
          ? `Recorded for ${memberLabel} via ${body.payment_method || "Transfer"}.`
          : `Recorded via ${body.payment_method || "Transfer"}.`,
        notification_type: "giving",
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
