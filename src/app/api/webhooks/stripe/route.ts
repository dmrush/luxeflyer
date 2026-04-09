import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js"; // Use standard client for admin access

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "dummy_key");

// Need service role key to bypass RLS for webhook
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dummy.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "dummy_key"
);

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Webhook signature verification failed.";
    console.error("Webhook signature verification failed.", message);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    const userId = session.metadata?.userId;
    const tokensToAdd = parseInt(session.metadata?.tokens || "0", 10);

    if (userId && tokensToAdd > 0) {
      // Fetch current balance
      const { data: profile, error: fetchError } = await supabaseAdmin
        .from("profiles")
        .select("token_balance")
        .eq("id", userId)
        .single();

      if (!fetchError && profile) {
        // Update balance
        const newBalance = profile.token_balance + tokensToAdd;
        const { error: updateError } = await supabaseAdmin
          .from("profiles")
          .update({ token_balance: newBalance })
          .eq("id", userId);

        if (updateError) {
          console.error("Failed to update user tokens:", updateError);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
