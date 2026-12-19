// src/app/api/subscription/verify/route.ts
import { NextResponse } from "next/server";
import { PRICING_PLANS, PlanId, BillingCycle, getPlanPrice } from "@/lib/pricingPlans";
import { checkModuleAccess, getChurchContext } from "@/lib/supabaseChurchContext";
import { ServerSubscription } from "../route";

// Server-side cache of processed references to ensure idempotency and prevent duplicate activation
const processedReferences = new Map<string, { subscription: ServerSubscription; timestamp: number }>();

export async function POST(request: Request) {
  try {
    const context = await getChurchContext();
    const denied = checkModuleAccess(context, "settings", { leadershipOnly: true });
    if (denied) return denied;

    const churchId = context.churchId!;
    const body = await request.json();
    const reference = String(body.reference || "").trim();
    const churchName = String(body.churchName || "Church Workspace").trim() || "Church Workspace";
    const { planId, billingCycle } = body;

    if (!reference) {
      return NextResponse.json(
        { success: false, error: "Payment reference is required." },
        { status: 400 }
      );
    }

    // 1. Idempotency Check: Prevent duplicate payment processing
    if (processedReferences.has(reference)) {
      const existing = processedReferences.get(reference)!;
      return NextResponse.json({
        success: true,
        alreadyProcessed: true,
        message: "Payment reference already verified and processed.",
        subscription: existing.subscription,
      });
    }

    // 2. Validate Plan & Expected Amount
    if (!planId || !PRICING_PLANS[planId as PlanId]) {
      return NextResponse.json(
        { success: false, error: "Invalid plan specified." },
        { status: 400 }
      );
    }

    const selectedPlan = PRICING_PLANS[planId as PlanId];
    const cycle: BillingCycle = billingCycle === "annual" ? "annual" : "monthly";
    const expectedAmount = getPlanPrice(selectedPlan.id, cycle);

    // 3. Real Server-Side Verification against Payment Provider
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return NextResponse.json(
        {
          success: false,
          status: "failed",
          error: "Payment verification is not configured on the server.",
        },
        { status: 503 }
      );
    }

    let verified = false;
    let paymentChannel = "Card Payment";
    let failureReason = "";

    try {
      const paystackRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
      });
      const paystackData = await paystackRes.json();

      if (paystackData.status && paystackData.data?.status === "success") {
        // Paystack returns amount in Kobo (1 Naira = 100 Kobo)
        const paidNaira = paystackData.data.amount / 100;
        if (paidNaira >= expectedAmount) {
          verified = true;
          paymentChannel = paystackData.data.channel || "Paystack";
        } else {
          failureReason = `Paid amount (₦${paidNaira}) is lower than required plan price (₦${expectedAmount}).`;
        }
      } else {
        failureReason = paystackData.message || "Paystack transaction was not successful.";
      }
    } catch {
      return NextResponse.json(
        {
          success: false,
          status: "pending",
          error: "Could not reach payment provider to verify transaction. Please check back shortly.",
        },
        { status: 502 }
      );
    }

    if (!verified) {
      return NextResponse.json(
        {
          success: false,
          status: "failed",
          error: failureReason || "Payment verification failed on the server.",
        },
        { status: 400 }
      );
    }

    // 4. Activate Paid Subscription Server-Side
    const now = new Date();
    const periodDurationMs = cycle === "annual" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
    const periodEnd = new Date(now.getTime() + periodDurationMs);

    const activeSubscription: ServerSubscription = {
      churchId,
      churchName,
      planId: selectedPlan.id,
      billingCycle: cycle,
      status: "active",
      amountPaid: expectedAmount,
      currency: "NGN",
      paymentReference: reference,
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: periodEnd.toISOString(),
      cancelAtPeriodEnd: false,
      paymentMethod: paymentChannel,
    };

    // Store in idempotency cache
    processedReferences.set(reference, {
      subscription: activeSubscription,
      timestamp: Date.now(),
    });

    return NextResponse.json({
      success: true,
      status: "active",
      message: `${selectedPlan.name} plan activated successfully for ${churchName}.`,
      subscription: activeSubscription,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Internal server error during payment verification.",
      },
      { status: 500 }
    );
  }
}
