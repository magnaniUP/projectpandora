import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { tryGetPublicAppUrl } from "@/lib/env";

function sanitizeRedirectPath(nextPath: string | null): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/dashboard";
  }
  return nextPath;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeRedirectPath(searchParams.get("next"));
  const resolved = tryGetPublicAppUrl();
  const baseUrl =
    process.env.NODE_ENV === "production" && resolved.ok ? resolved.url : origin;

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${baseUrl}${next}`);
    }
  }

  const loginUrl = new URL("/login", baseUrl);
  loginUrl.searchParams.set("error", "callback_invalid");
  return NextResponse.redirect(loginUrl);
}
