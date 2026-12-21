import { getLocalAssistantStatus } from "@/lib/ai-assistant";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasExternalKey = Boolean(
    process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY
  );
  if (!hasExternalKey) {
    return Response.json(getLocalAssistantStatus());
  }
  return Response.json({
    configured: true,
    providerName: process.env.OPENAI_API_KEY
      ? "OpenAI"
      : process.env.GEMINI_API_KEY
      ? "Google Gemini"
      : "Anthropic",
    mode: "external_llm",
    noticeParserReady: true,
    message: "Provedor de IA detectado no ambiente do servidor.",
  });
}
