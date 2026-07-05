import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { refreshSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const response = NextResponse.next();
  response.headers.set("x-jeevana-path", pathname);
  response.headers.set("x-jeevana-runtime", "proxy");
  return refreshSupabaseSession(request, response);
}

export const config = {
  matcher: [
    "/chat/:path*",
    "/life-feed/:path*",
    "/dashboard/:path*",
    "/life-logs/:path*",
    "/activities/:path*",
    "/habits/:path*",
    "/reminders/:path*",
    "/finance/:path*",
    "/insights/:path*",
    "/memory-center/:path*",
    "/calendar/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/admin",
  ],
};
