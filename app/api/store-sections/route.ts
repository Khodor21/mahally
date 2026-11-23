import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

// GET
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const storeId = searchParams.get("storeId");
  const sectionType = searchParams.get("type");

  const { data, error } = await supabaseAdmin
    .from("store_sections")
    .select("variant")
    .eq("store_id", storeId)
    .eq("section_type", sectionType)
    .single();

  if (error) return NextResponse.json({ success: false }, { status: 500 });
  return NextResponse.json({ success: true, data });
}

// PUT
export async function PUT(request: NextRequest) {
  const { storeId, section_type, variant } = await request.json();

  const { error } = await supabaseAdmin
    .from("store_sections")
    .update({ variant })
    .eq("store_id", storeId)
    .eq("section_type", section_type);

  if (error) return NextResponse.json({ success: false }, { status: 500 });
  return NextResponse.json({ success: true });
}
