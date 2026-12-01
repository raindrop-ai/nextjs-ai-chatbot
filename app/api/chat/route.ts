import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { after } from "next/server";
import { telemetry } from "@/lib/raindrop";
import { getUserId } from "@/lib/user";

// Included in the AI Gateway free tier, so the template works without buying credits.
const MODEL = "openai/gpt-5.4-nano";

type ChatRequest = {
  id?: string;
  messages?: UIMessage[];
};

export async function POST(req: Request) {
  const { id: chatId, messages }: ChatRequest = await req.json();
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "messages is required" }, { status: 400 });
  }

  const userId = await getUserId();

  // Send buffered events and traces once the response has finished streaming.
  after(() => telemetry.flush());

  const result = streamText({
    model: MODEL,
    system:
      "You are a helpful assistant. Answer clearly and keep replies short unless the user asks for detail.",
    messages: await convertToModelMessages(messages),
    // Raindrop records an event only when the call has a user id. Only the keys
    // marked true in includeRuntimeContext reach Raindrop.
    runtimeContext: { userId, conversationId: chatId },
    telemetry: {
      functionId: "chat",
      includeRuntimeContext: { userId: true, conversationId: true },
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      originalMessages: messages,
      sendReasoning: false,
      onError: (error) => {
        console.error(error);
        return "The model request failed. Check the server logs for details.";
      },
    }),
  });
}
