import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders,
  });
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return reply(405, { error: "Method not allowed" });
  }

  let body: { name?: unknown; message?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: "Invalid JSON body" });
  }

  // Honeypot: quietly accept automated submissions without storing them.
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return reply(200, { ok: true });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || name.length > 50) {
    return reply(400, { error: "Name must be between 1 and 50 characters." });
  }
  if (!message || message.length > 600) {
    return reply(400, { error: "Feedback must be between 1 and 600 characters." });
  }

  // Supabase's gateway supplies the client address in forwarded headers.
  // Store only a SHA-256 hash; never persist the raw IP address.
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    forwarded;

  if (!clientIp) {
    return reply(400, { error: "Could not verify the request. Please try again." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Missing Supabase server environment variables.");
    return reply(500, { error: "Feedback service is not configured yet." });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ipHash = await sha256(clientIp);
  const { data, error } = await supabase.rpc("submit_site_feedback", {
    p_name: name,
    p_message: message,
    p_ip_hash: ipHash,
  });

  if (error) {
    if (error.message === "COOLDOWN") {
      const retryAfter = Math.max(1, Number.parseInt(error.details || "300", 10) || 300);
      return new Response(JSON.stringify({
        error: "Please wait before submitting feedback again.",
        retry_after_seconds: retryAfter,
      }), {
        status: 429,
        headers: { ...corsHeaders, "Retry-After": String(retryAfter) },
      });
    }

    console.error("Feedback database error:", error.message);
    return reply(500, { error: "Could not save feedback. Please try again later." });
  }

  return reply(201, { ok: true, feedback: data });
});
