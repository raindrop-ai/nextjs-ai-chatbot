import { raindrop } from "@raindrop-ai/ai-sdk";
import { getIntegrationToken, IntegrationTokenError } from "@vercel/integrations";
import { registerTelemetry } from "ai";

const globalForRaindrop = globalThis as typeof globalThis & {
  raindropTelemetry?: ReturnType<typeof raindrop>;
};

// Vercel sets VERCEL on deployments that expose system environment variables;
// `vercel env pull` writes VERCEL_OIDC_TOKEN for local runs.
const onVercel = Boolean(process.env.VERCEL || process.env.VERCEL_OIDC_TOKEN);

const TOKEN_RETRY_MS = 5 * 60 * 1000;
let writeKeyUntil = 0;

// A short-lived token for the Raindrop resource connected to this project. When Vercel
// can't issue one and RAINDROP_WRITE_KEY is set, the key is used for 5 minutes instead.
async function vercelToken(): Promise<string> {
  const writeKey = process.env.RAINDROP_WRITE_KEY;
  if (writeKey && Date.now() < writeKeyUntil) return writeKey;
  try {
    return await getIntegrationToken("raindrop");
  } catch (error) {
    if (!writeKey) throw error;
    if (Date.now() >= writeKeyUntil) {
      writeKeyUntil = Date.now() + TOKEN_RETRY_MS;
      console.warn(`[raindrop] No Vercel token (${errorLabel(error)}); using RAINDROP_WRITE_KEY for 5 minutes.`);
    }
    return writeKey;
  }
}

// The error's code (like not_found) or class name, never its message.
function errorLabel(error: unknown): string {
  if (error instanceof IntegrationTokenError && /^[a-z_]{1,40}$/.test(error.code)) return error.code;
  return error instanceof Error ? error.name : "error";
}

function register() {
  // Without a token or RAINDROP_WRITE_KEY, nothing is sent.
  // RAINDROP_PROJECT_ID is read from the environment.
  const telemetry = raindrop({ writeKey: onVercel ? vercelToken : process.env.RAINDROP_WRITE_KEY });
  registerTelemetry(telemetry);
  return telemetry;
}

// registerTelemetry adds to a global list, so register once per process,
// even when the dev server reloads this module.
export const telemetry = (globalForRaindrop.raindropTelemetry ??= register());
