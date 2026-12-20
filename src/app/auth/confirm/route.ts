import { type EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const flow = searchParams.get("flow");
  const nextParam = searchParams.get("next");

  const redirectTo = request.nextUrl.clone();

  const resolveSuccessPath = (resolvedType: string | null) => {
    if (resolvedType === "recovery" || flow === "recovery") {
      return "/auth?mode=update-password";
    }
    if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
      return nextParam;
    }
    return "/onboarding";
  };

  const buildRedirect = (targetPath: string) => {
    const url = request.nextUrl.clone();
    const [pathname, query] = targetPath.split("?");
    url.pathname = pathname || "/onboarding";
    url.search = query ? `?${query}` : "";
    return NextResponse.redirect(url);
  };

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return buildRedirect(resolveSuccessPath(type || flow));
    }
  } else if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      return buildRedirect(resolveSuccessPath(type));
    }
  }

  // Redirect back to login/auth page with verification failure indicator
  redirectTo.pathname = "/auth";
  redirectTo.searchParams.delete("token_hash");
  redirectTo.searchParams.delete("type");
  redirectTo.searchParams.delete("code");
  redirectTo.searchParams.delete("flow");
  redirectTo.searchParams.set("error", "verification-failed");
  if (flow === "recovery" || type === "recovery") {
    redirectTo.searchParams.set("mode", "forgot");
  }
  return NextResponse.redirect(redirectTo);
}
