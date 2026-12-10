import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const hookSecret = Deno.env.get("SEND_SMS_HOOK_SECRET")?.replace("v1,whsec_", "");
  const apiKey = Deno.env.get("TWOFACTOR_API_KEY");
  const templateName = Deno.env.get("TWOFACTOR_TEMPLATE_NAME");

  if (!hookSecret || !apiKey || !templateName) {
    console.error("2Factor SMS hook is missing required server configuration");
    return json({ error: "SMS provider is not configured" }, 500);
  }

  try {
    const rawBody = await req.text();
    const headers = Object.fromEntries(req.headers.entries());
    const webhook = new Webhook(hookSecret);
    const event = webhook.verify(rawBody, headers) as {
      user?: { phone?: string };
      sms?: { otp?: string };
    };

    const phone = event.user?.phone ?? "";
    const otp = event.sms?.otp ?? "";

    // Supabase remains the source of truth for OTP generation and verification.
    // 2Factor only transports the exact OTP supplied in the signed Auth hook.
    if (!phone.startsWith("+") || !/^[1-9][0-9]{7,14}$/.test(phone.slice(1)) || !/^[0-9]{6,10}$/.test(otp)) {
      console.error("Rejected malformed Supabase SMS hook payload");
      return json({ error: "Invalid SMS hook payload" }, 400);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4200);

    let providerResponse: Response;
    try {
      providerResponse = await fetch("https://2factor.in/API/V1/OTP/SEND", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
        },
        body: JSON.stringify({
          to: phone,
          template_name: templateName,
          var1: otp,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    const providerBody = await providerResponse.json().catch(() => ({}));
    const providerStatus = String(
      (providerBody as { status?: unknown }).status ?? "",
    ).toLowerCase();

    if (!providerResponse.ok || providerStatus !== "sent") {
      // Do not log provider payloads: they may contain recipient or message data.
      console.error("2Factor rejected the OTP send request", {
        httpStatus: providerResponse.status,
        providerStatus: providerStatus || "missing",
      });
      return json({ error: "SMS delivery request failed" }, 502);
    }

    return json({});
  } catch (error) {
    // Webhook signature failures and provider/network errors fail closed.
    console.error("2Factor SMS hook failed", {
      reason: error instanceof Error ? error.name : "unknown",
    });
    return json({ error: "SMS hook verification or delivery failed" }, 400);
  }
});
