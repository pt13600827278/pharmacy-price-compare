import { NextResponse } from "next/server";
import { buildCompetitorData } from "@/lib/competitor";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(buildCompetitorData());
}
