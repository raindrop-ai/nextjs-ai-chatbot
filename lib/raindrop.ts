import { raindrop } from "@raindrop-ai/ai-sdk";
import { getIntegrationToken } from "@vercel/integrations";
import { registerTelemetry } from "ai";

const globalForRaindrop = globalThis as typeof globalThis & {
  raindropTelemetry?: ReturnType<typeof raindrop>;
};

// Vercel sets VERCEL on deployments that expose system environment variables;
// `vercel env pull` writes VERCEL_OIDC_TOKEN for local runs.
const onVercel = Boolean(process.env.VERCEL || process.env.VERCEL_OIDC_TOKEN);

function register() {
  // With onVercel, each send uses a short-lived token for the Raindrop resource connected
  // to this project. Otherwise it uses RAINDROP_WRITE_KEY; without one, nothing is sent.
  // RAINDROP_PROJECT_ID is read from the environment.
  const telemetry = raindrop({
    writeKey: onVercel ? () => getIntegrationToken("raindrop") : process.env.RAINDROP_WRITE_KEY,
  });
  registerTelemetry(telemetry);
  return telemetry;
}

// registerTelemetry adds to a global list, so register once per process,
// even when the dev server reloads this module.
export const telemetry = (globalForRaindrop.raindropTelemetry ??= register());
