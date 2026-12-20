import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return NextResponse.next({ request });

  const hostname = request.nextUrl.hostname.toLowerCase().replace(/\.$/, "");
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  let appHostname = "";
  if (configuredSiteUrl) {
    try {
      appHostname = new URL(configuredSiteUrl).hostname.toLowerCase();
    } catch {
      appHostname = "";
    }
  }

  const isAppHostname =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    (appHostname && hostname === appHostname);

  if (!isAppHostname && hostname && request.nextUrl.pathname === "/") {
    try {
      const endpoint = new URL("/rest/v1/published_custom_domains", url);
      endpoint.searchParams.set("hostname", `eq.${hostname}`);
      endpoint.searchParams.set("select", "slug");
      endpoint.searchParams.set("limit", "1");
      const mapping = await fetch(endpoint, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        cache: "no-store",
      });
      if (mapping.ok) {
        const rows = await mapping.json() as { slug: string }[];
        if (rows.length === 1) {
          return NextResponse.rewrite(new URL(`/site/${encodeURIComponent(rows[0].slug)}`, request.url));
        }
      }
    } catch {
      return NextResponse.next({ request });
    }
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
