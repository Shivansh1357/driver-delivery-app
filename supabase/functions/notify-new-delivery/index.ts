import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DeliveryPayload {
  delivery_id: string;
  order_id: string;
  driver_id: string;
  customer_name: string;
  address: string;
}

interface WebhookPayload {
  type: "INSERT";
  table: string;
  record: {
    id: string;
    order_id: string;
    driver_id: string;
    customer_name: string;
    address: string;
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const payload: DeliveryPayload | WebhookPayload = await req.json();

    // Handle both direct calls and webhook payloads
    let deliveryData: DeliveryPayload;
    if ("record" in payload) {
      deliveryData = {
        delivery_id: payload.record.id,
        order_id: payload.record.order_id,
        driver_id: payload.record.driver_id,
        customer_name: payload.record.customer_name,
        address: payload.record.address,
      };
    } else {
      deliveryData = payload;
    }

    const { driver_id, order_id, customer_name, address } = deliveryData;

    if (!driver_id) {
      return new Response(
        JSON.stringify({ error: "No driver_id provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Get driver's push tokens
    const { data: tokens, error: tokenError } = await supabaseAdmin
      .from("push_tokens")
      .select("expo_push_token")
      .eq("driver_id", driver_id)
      .eq("is_active", true);

    if (tokenError) {
      throw new Error(`Failed to fetch push tokens: ${tokenError.message}`);
    }

    if (!tokens || tokens.length === 0) {
      return new Response(
        JSON.stringify({ message: "No active push tokens for driver" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Send Expo push notifications
    const messages = tokens.map((token: { expo_push_token: string }) => ({
      to: token.expo_push_token,
      sound: "default",
      title: `New Delivery: ${order_id}`,
      body: `${customer_name} - ${address}`,
      data: { deliveryId: deliveryData.delivery_id },
      channelId: "deliveries",
    }));

    const expoPushResponse = await fetch(
      "https://exp.host/--/api/v2/push/send",
      {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Accept-Encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messages),
      }
    );

    const expoPushResult = await expoPushResponse.json();

    return new Response(
      JSON.stringify({
        success: true,
        tokens_notified: tokens.length,
        expo_result: expoPushResult,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Push notification error:", message);

    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
