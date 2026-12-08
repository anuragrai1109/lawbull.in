// Provider-neutral, signed call-event ingestion endpoint.
// Deploy as a Supabase Edge Function named "call-events".
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CALL_WEBHOOK_SECRET.
// Provider adapters must map vendor payloads into the canonical JSON contract below.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type,x-lawbull-signature",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
};

function hex(bytes: Uint8Array) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function validSignature(raw: string, signature: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const supplied = signature.replace(/^sha256=/i, "").toLowerCase();
  return safeEqual(hex(new Uint8Array(digest)), supplied);
}
function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("CALL_WEBHOOK_SECRET");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !url || !serviceKey) return response({ error: "Webhook is not configured" }, 503);

  const raw = await req.text();
  if (raw.length > 32_000) return response({ error: "Payload too large" }, 413);
  const signature = req.headers.get("x-lawbull-signature") || "";
  if (!await validSignature(raw, signature, secret)) return response({ error: "Invalid signature" }, 401);

  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return response({ error: "Invalid JSON" }, 400); }

  const provider = String(body.provider || "").trim().slice(0, 80);
  const externalId = String(body.external_call_id || "").trim().slice(0, 200);
  const employeeId = String(body.employee_id || "");
  const leadId = body.lead_id ? String(body.lead_id) : null;
  const direction = String(body.direction || "");
  const status = String(body.call_status || "completed");
  const startedAt = String(body.started_at || "");
  const duration = Number(body.duration_seconds || 0);
  const phoneLast4 = String(body.phone_last4 || "");
  const allowedStatuses = ["completed", "missed", "busy", "no_answer", "failed"];

  if (!provider || !externalId || !/^[0-9a-f-]{36}$/i.test(employeeId) ||
      (leadId && !/^[0-9a-f-]{36}$/i.test(leadId)) ||
      !["inbound", "outbound"].includes(direction) ||
      !allowedStatuses.includes(status) ||
      !Number.isInteger(duration) || duration < 0 || duration > 86400 ||
      (phoneLast4 && !/^\d{4}$/.test(phoneLast4)) ||
      !Number.isFinite(Date.parse(startedAt))) {
    return response({ error: "Payload validation failed" }, 422);
  }

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const row = {
    provider, external_call_id: externalId, employee_id: employeeId, lead_id: leadId,
    direction, call_status: status, disposition: String(body.disposition || "").slice(0, 120),
    phone_last4: phoneLast4, duration_seconds: duration,
    started_at: new Date(startedAt).toISOString(), notes: String(body.notes || "").slice(0, 1000),
  };
  const { data, error } = await db.from("crm_call_events")
    .upsert(row, { onConflict: "provider,external_call_id" })
    .select("id,provider,external_call_id,started_at")
    .single();

  if (error) return response({ error: "Could not save call event", detail: error.message }, 500);
  return response({ ok: true, event: data }, 202);
});
