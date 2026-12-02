# AI Chatbot with Raindrop

A Next.js chatbot built on the [AI SDK](https://ai-sdk.dev) and [Vercel AI Gateway](https://vercel.com/ai-gateway). Every reply is sent to [Raindrop](https://www.raindrop.ai) as an event with the prompt, the reply, the model and an anonymous user id, so you can find issues in real conversations.

It uses the Raindrop SDK (`@raindrop-ai/ai-sdk`), so it works on every Vercel plan, including Hobby.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fraindrop-ai%2Fnextjs-ai-chatbot&project-name=ai-chatbot-with-raindrop&repository-name=ai-chatbot-with-raindrop&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22raindrop%22%2C%22productSlug%22%3A%22raindrop%22%2C%22protocol%22%3A%22observability%22%2C%22allowConnectExistingProduct%22%3Atrue%7D%5D)

## Deploy

1. Click **Deploy with Vercel**. Vercel copies this repository to your Git account and asks you to install Raindrop from the Vercel Marketplace, or to pick your existing Raindrop resource.
2. Raindrop adds `RAINDROP_PROJECT_ID` to the project, and `RAINDROP_WRITE_KEY` unless the resource accepts short-lived tokens only. The deployed app authenticates to Raindrop with short-lived tokens that Vercel issues for your resource, using `RAINDROP_WRITE_KEY` whenever Vercel can't issue one, and to AI Gateway with the project's OIDC token, so it needs no model API key.
3. Open the deployed app and send a message. AI Gateway needs a payment method on your Vercel team before it serves requests, even on its free tier. If the chat fails, add one under **AI Gateway** in the Vercel dashboard.
4. In the Vercel dashboard, open **Integrations → Raindrop** and click **Open in Raindrop**. The conversation appears as an event within a few seconds.

## Run locally

Use Node.js 22 or later.

```bash
pnpm install
vercel link       # pick the existing Vercel project connected to your Raindrop resource
vercel env pull   # writes VERCEL_OIDC_TOKEN and the project's Development variables to .env.local
pnpm dev
```

With the pulled `VERCEL_OIDC_TOKEN`, the app gets Raindrop tokens the same way it does on Vercel, as long as the Raindrop resource is connected to the project's Development environment. A resource that accepts tokens only has no `RAINDROP_WRITE_KEY`, so run it this way. Without the Vercel CLI, copy `.env.example` to `.env.local` and fill in the values, including `RAINDROP_WRITE_KEY` and an `AI_GATEWAY_API_KEY`. Without a Vercel token or `RAINDROP_WRITE_KEY`, the app still runs; it just sends nothing to Raindrop.

## How it works

- `lib/raindrop.ts` registers Raindrop with the AI SDK once: `registerTelemetry(raindrop({ writeKey }))`. On Vercel deployments (where Vercel sets `VERCEL` while the project's **Enable access to System Environment Variables** setting is on) and in local runs with a pulled `VERCEL_OIDC_TOKEN`, `writeKey` is `vercelToken`, which calls `getIntegrationToken("raindrop")` from `@vercel/integrations`. That uses the project's OIDC token to get a short-lived token for the Raindrop resource connected to the project and caches it until shortly before it expires. When Vercel can't issue a token and `RAINDROP_WRITE_KEY` is set, `vercelToken` logs a warning and uses the key for 5 minutes, then tries the token again. Off Vercel, `writeKey` is `RAINDROP_WRITE_KEY`. `RAINDROP_PROJECT_ID` names the Raindrop project. If you connected the resource with a custom environment variable prefix, change `vercelToken` to call `getIntegrationToken("raindrop/PREFIX")` and read `PREFIX_RAINDROP_WRITE_KEY`, and pass the prefixed key and `PREFIX_RAINDROP_PROJECT_ID` to `raindrop()`.
- `app/api/chat/route.ts` passes the user id and chat id to `streamText` in `runtimeContext` and lists them in `telemetry.includeRuntimeContext`, which is how they reach Raindrop. Raindrop records an event only when a call has a user id.
- `lib/user.ts` gives each browser a random id in a cookie. In your own app, use your signed-in user's id instead.
- `after(() => telemetry.flush())` sends buffered data after the response finishes, before the function stops.

To change the model, edit `MODEL` in `app/api/chat/route.ts`. The default is in the AI Gateway free tier; other models may need [AI Gateway credits](https://vercel.com/docs/ai-gateway/pricing).

## Already have an AI SDK app?

You don't need this template. Add the SDK to your app, or, on paid Vercel Pro or Enterprise with AI SDK 7 on Node.js routes, send its traces through a Vercel trace drain instead: see [Raindrop on the Vercel Marketplace](https://www.raindrop.ai/docs/integrations/vercel-marketplace). Use one per app; with both, conversations can be recorded twice.

## License

MIT
