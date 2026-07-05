import { createServerClient } from "@supabase/ssr";
import type { CookieOptionsWithName } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { hasSupabaseConfigured, requireSupabaseCredentials } from "@/lib/env";

export async function refreshSupabaseSession(
  request: NextRequest,
  response: NextResponse,
) {
  if (!hasSupabaseConfigured()) {
    return response;
  }

  const { url, anonKey } = requireSupabaseCredentials();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options?: CookieOptionsWithName;
        }>,
      ) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}
