import { NextResponse } from "next/server";
import { PLATFORMS } from "@/lib/platforms";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ platforms: PLATFORMS });
}
