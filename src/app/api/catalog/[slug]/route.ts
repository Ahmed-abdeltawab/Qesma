import { NextRequest, NextResponse } from "next/server";
import { getCatalogPlanBySlug } from "@/features/catalog/queries";
import { planSlugSchema } from "@/features/catalog/schemas";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/catalog/[slug]">
) {
  const { slug } = await ctx.params;
  const parsed = planSlugSchema.safeParse(slug);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan slug" }, { status: 400 });
  }

  const plan = await getCatalogPlanBySlug(parsed.data);
  if (!plan) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  return NextResponse.json({ plan }, { status: 200 });
}
