// src/app/api/subscription/route.ts
import { NextResponse } from "next/server";

export interface ServerSubscription {
  churchId: string;
  churchName: string;
  planId: string;
  billingCycle: string;
  status: "active" | "grace_period" | "cancelled" | "expired";
  amountPaid: number;
  currency: string;
  paymentReference: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  paymentMethod: string;
}

const DISABLED_PAYLOAD = {
  success: false,
  disabled: true,
  error:
    "Subscription API routes are temporarily disabled until live Paystack verification and database storage are enabled.",
};

export async function GET() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}

export async function POST() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}

export async function PUT() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}

export async function PATCH() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}

export async function DELETE() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}
