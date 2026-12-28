// src/app/api/subscription/verify/route.ts
import { NextResponse } from "next/server";

const DISABLED_PAYLOAD = {
  success: false,
  disabled: true,
  error:
    "Payment verification is temporarily disabled until live Paystack checkout and database storage are enabled.",
};

export async function GET() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}

export async function POST() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}
