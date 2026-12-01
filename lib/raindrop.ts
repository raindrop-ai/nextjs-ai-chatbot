import { raindrop } from "@raindrop-ai/ai-sdk";
import { registerTelemetry } from "ai";

const globalForRaindrop = globalThis as typeof globalThis & {
  raindropTelemetry?: ReturnType<typeof raindrop>;
};

function register() {
  // Reads RAINDROP_WRITE_KEY and RAINDROP_PROJECT_ID. Without a write key, nothing is sent.
  const telemetry = raindrop();
  registerTelemetry(telemetry);
  return telemetry;
}

// registerTelemetry adds to a global list, so register once per process,
// even when the dev server reloads this module.
export const telemetry = (globalForRaindrop.raindropTelemetry ??= register());
