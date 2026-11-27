import { runDailyJob } from "@/server/jobs";

export const dynamic = "force-dynamic";

/** Called once a day by Vercel Cron (or any scheduler) with `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const summary = await runDailyJob();
  return Response.json(summary);
}
