import { env } from "@/lib/env";

function isAuthorized(request: Request) {
  if (!env.CRON_SECRET) {
    return false;
  }

  return request.headers.get("authorization") === `Bearer ${env.CRON_SECRET}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  return Response.json({
    accepted: true,
    job: "daily-summary",
    note: "Hubungkan endpoint ini ke queue worker untuk generate ringkasan harian.",
  });
}
