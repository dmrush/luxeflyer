import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TIERS = new Set([1, 5, 20]);

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => null)) as { tier?: unknown } | null;
    const tier = typeof body?.tier === "number" ? body.tier : Number(body?.tier);

    if (!Number.isFinite(tier) || !ALLOWED_TIERS.has(tier)) {
      return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("token_balance")
      .eq("id", user.id)
      .single();

    if (profile) {
      await supabase
        .from("profiles")
        .update({ token_balance: profile.token_balance + tier })
        .eq("id", user.id);
    }

    const successUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/?success=true`;
    
    return NextResponse.json({ sessionId: "dummy_session_id", url: successUrl });
  } catch (error: unknown) {
    console.error("Checkout Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
