import { NextResponse } from "next/server";
import { getGadgetCatalog } from "@/lib/gadget-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const brands = await getGadgetCatalog();
  return NextResponse.json({ brands });
}