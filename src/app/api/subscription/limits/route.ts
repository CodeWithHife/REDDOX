// src/app/api/subscription/limits/route.ts
import { NextResponse } from "next/server";

const DISABLED_PAYLOAD = {
  success: false,
  allowed: false,
  disabled: true,
  error:
    "Subscription limit checks via this endpoint are temporarily disabled until database-backed billing is enabled.",
};

export async function GET() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}

export async function POST() {
  return NextResponse.json(DISABLED_PAYLOAD, { status: 503 });
}
