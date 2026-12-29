import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const createClient = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: authData } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  if (pathname === "/portal") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    return NextResponse.redirect(redirectUrl);
  }

  const protectedRouteNames = [
    "/members", "/attendance", "/events", "/finances", "/visitors",
    "/sermons", "/reports", "/staff", "/notifications", "/settings", "/onboarding", "/church-memory",
  ];
  const isDashboardInvite =
    pathname === "/dashboard" && request.nextUrl.searchParams.get("invite") === "1";

  const protectedRoutes =
    (pathname === "/dashboard" && !isDashboardInvite) ||
    (pathname.startsWith("/portal/") &&
      pathname !== "/portal/login" &&
      pathname !== "/portal/checkin") ||
    protectedRouteNames.includes(pathname);

  if (pathname === "/login") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/auth";
    redirectUrl.searchParams.set("mode", "signin");
    return NextResponse.redirect(redirectUrl);
  }

  if (protectedRoutes && !authData.user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/auth";
    redirectUrl.searchParams.set("mode", "signin");
    return NextResponse.redirect(redirectUrl);
  }

  if (protectedRoutes && authData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("church_id,onboarding_completed,role")
      .eq("id", authData.user.id)
      .maybeSingle();

    const onboardingComplete = profile?.onboarding_completed === true && Boolean(profile?.church_id);

    if (pathname === "/onboarding" && onboardingComplete) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/dashboard";
      return NextResponse.redirect(redirectUrl);
    }

    if ((pathname === "/dashboard" || pathname.startsWith("/portal/") || pathname === "/church-memory") && !isDashboardInvite && !onboardingComplete) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/onboarding";
      return NextResponse.redirect(redirectUrl);
    }

    if (pathname === "/church-memory") {
      const allowed = ["admin", "pastor", "leader", "department_leader", "usher", "finance", "media"];
      if (!allowed.includes(String(profile?.role || "").toLowerCase())) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/dashboard";
        return NextResponse.redirect(redirectUrl);
      }
    }
  }

  return supabaseResponse;
};
