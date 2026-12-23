// gq-apply runtime configuration: environment variables only (no values in code), the CORS header and the self-call used to chain steps.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";
export const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
export const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
export const KEY = Deno.env.get("GEMINI_API_KEY") || "";
export const SELF = Deno.env.get("SUPABASE_URL") + "/functions/v1/gq-apply";
// Each step runs in its own short invocation (well inside the time limit) and hands over to the next one.
export function chain(k: string, apikey: string, id: number, job: string, step: number) {
  return fetch(SELF, { method: "POST", headers: { "Content-Type": "application/json", apikey, Authorization: `Bearer ${apikey}` }, body: JSON.stringify({ k, action: "req_step", id, job, step }) }).then((r) => r.text()).catch(() => {});
}
