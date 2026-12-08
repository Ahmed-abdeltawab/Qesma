import { NextRequest, NextResponse } from "next/server";
import { getCatalogPlans, getCatalogSummary } from "@/features/catalog/queries";
import { catalogQueryParamsSchema } from "@/features/catalog/schemas";

export async function GET(request: NextRequest) {
  const rawTrack = request.nextUrl.searchParams.get("track") ?? undefined;
  const parsed = catalogQueryParamsSchema.safeParse({ track: rawTrack });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid track filter" },
      { status: 400 }
    );
  }

  const { track } = parsed.data;

  if (!track) {
    const summary = await getCatalogSummary();
    return NextResponse.json(summary, { status: 200 });
  }

  const plans = await getCatalogPlans(track);
  return NextResponse.json({ plans, count: plans.length }, { status: 200 });
}
