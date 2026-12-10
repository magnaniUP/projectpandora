import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import { Database } from "@/types/database";

const PUBLIC_ROUTES = [
  "/login",
  "/setup",
  "/forgot-password",
  "/reset-password",
  "/request-access",
  "/auth/callback",
  "/auth/confirm",
  "/invite/accept",
  "/api/auth/login",
  "/api/setup",
  "/api/agents/activate",
  "/api/agents/inventory",
  "/api/agents/policy",
];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

let cachedOwnerExists = false;

async function hasPlatformOwner(): Promise<boolean> {
  if (cachedOwnerExists) return true;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!env.supabaseUrl || !serviceKey) return true;

  try {
    const [ownerRes, settingsRes] = await Promise.all([
      fetch(
        `${env.supabaseUrl}/rest/v1/profiles?select=id&global_role=eq.platform_owner&limit=1`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
          cache: "no-store",
        }
      ),
      fetch(
        `${env.supabaseUrl}/rest/v1/platform_settings?select=initialized_at&id=eq.global&limit=1`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
          cache: "no-store",
        }
      ),
    ]);

    if (ownerRes.ok) {
      const rows = (await ownerRes.json()) as Array<{ id: string }>;
      if (rows.length > 0) {
        cachedOwnerExists = true;
        return true;
      }
    }

    if (settingsRes.ok) {
      const sRows = (await settingsRes.json()) as Array<{ initialized_at: string | null }>;
      if (sRows[0]?.initialized_at) {
        cachedOwnerExists = true;
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Atualiza os cookies de sessão via @supabase/ssr e protege rotas privadas.
 * Importante: a autorização continua sendo validada no servidor (Server Components/Actions)
 * e pelo RLS no PostgreSQL.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return response;
  }

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabaseAnonKey,
    {
      ...(typeof globalThis.WebSocket === "undefined"
        ? { realtime: { transport: class NoopWebSocket {} as unknown as typeof WebSocket } }
        : {}),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (
    !user &&
    pathname !== "/setup" &&
    !pathname.startsWith("/api/") &&
    (pathname === "/" || pathname === "/login" || !isPublicRoute(pathname))
  ) {
    const ownerExists = await hasPlatformOwner();
    if (!ownerExists) {
      const setupUrl = request.nextUrl.clone();
      setupUrl.pathname = "/setup";
      setupUrl.search = "";
      return NextResponse.redirect(setupUrl);
    }
  }

  if (!user && !isPublicRoute(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    if (pathname !== "/") {
      loginUrl.searchParams.set("redirectTo", `${pathname}${search}`);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname === "/login") {
    const rawRedirect = request.nextUrl.searchParams.get("redirectTo");
    const safeTarget =
      rawRedirect &&
      rawRedirect.startsWith("/") &&
      !rawRedirect.startsWith("//") &&
      !rawRedirect.startsWith("/login")
        ? rawRedirect
        : "/dashboard";
    const targetUrl = new URL(safeTarget, request.url);
    return NextResponse.redirect(targetUrl);
  }

  return response;
}
