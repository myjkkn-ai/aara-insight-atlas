import { GatewayError, streamChatCompletion } from "@lovable.dev/ai-gateway";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { parseBusinessIntelligence } from "@/lib/business-intelligence";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const daysInput = z.object({ days: z.number().int().min(1).max(365) });
const questionInput = z.object({ question: z.string().trim().min(2).max(1000) });

export const getBusinessIntelligence = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => daysInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: summary, error } = await context.supabase.rpc("get_business_intelligence", { p_days: data.days });
    if (error) throw new Error("Your business intelligence summary is unavailable right now.");
    return parseBusinessIntelligence(summary);
  });

export const getBusinessAssistantMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: business, error: businessError } = await context.supabase.from("businesses").select("id").eq("owner_id", context.userId).maybeSingle();
    if (businessError || !business) throw new Error("Your shop could not be found.");
    const { data: messages, error } = await context.supabase.from("ai_business_messages").select("id, role, content, created_at").eq("business_id", business.id).order("created_at", { ascending: false }).limit(20);
    if (error) throw new Error("Your assistant history is unavailable right now.");
    return (messages ?? []).reverse().map((message) => ({ ...message, role: message.role === "assistant" ? "assistant" as const : "user" as const }));
  });

export const askBusinessAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => questionInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: business, error: businessError } = await context.supabase.from("businesses").select("id, name, category, location").eq("owner_id", context.userId).maybeSingle();
    if (businessError || !business) throw new Error("Your shop could not be found.");

    const { data: summary, error: summaryError } = await context.supabase.rpc("get_business_intelligence", { p_days: 30 });
    if (summaryError) throw new Error("Your business intelligence summary is unavailable right now.");
    const intelligence = parseBusinessIntelligence(summary);
    const { data: storedMessages } = await context.supabase.from("ai_business_messages").select("role, content").eq("business_id", business.id).order("created_at", { ascending: false }).limit(8);

    const { error: questionError } = await context.supabase.from("ai_business_messages").insert({ business_id: business.id, owner_id: context.userId, role: "user", content: data.question });
    if (questionError) throw new Error("Your question could not be saved.");

    const history = (storedMessages ?? []).reverse().map((message) => ({ role: message.role === "assistant" ? "assistant" as const : "user" as const, content: message.content }));
    const system = `You are AARA AI, a business intelligence assistant for one entrepreneur. Use only the evidence in BUSINESS DATA. Never invent sales, visitor activity, customer preferences, competitor information, price ranges, or external trends. The app has no connected external-market research source, so say that clearly when asked about competitors, market prices, current trends, or locations outside the provided data. Treat product views as attention, not purchases. Treat current cart units as current cart state, not historical add-to-cart events. Never disclose customer identities or private data. If data is sparse, say "Insufficient data" and specify what would make the answer more useful. Write concise, actionable plain text with an Evidence section naming the figures and the 30-day window. Do not use Markdown characters.\n\nSHOP: ${business.name} (${business.category})\nLOCATION: ${business.location ?? "Not recorded"}\nBUSINESS DATA (30 days): ${JSON.stringify(intelligence)}`;

    try {
      const stream = await streamChatCompletion({ model: "openai/gpt-6.1-sol", messages: [{ role: "system", content: system }, ...history, { role: "user", content: data.question }], reasoning_effort: "low", verbosity: "low" });
      let answer = "";
      for await (const event of stream) {
        if ("choices" in event) {
          const chunk = event.choices[0]?.delta.content;
          if (chunk) answer += chunk;
        }
      }
      const content = answer.trim();
      if (!content) return { answer: null, error: "AARA AI did not return an answer. Please try again." };
      const { error: answerError } = await context.supabase.from("ai_business_messages").insert({ business_id: business.id, owner_id: context.userId, role: "assistant", content });
      if (answerError) throw new Error("The assistant answer could not be saved.");
      return { answer: content, error: null };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("AARA AI gateway error", { code: error.code, status: error.httpStatus, ids: error.ids });
        return { answer: null, error: "AARA AI is temporarily unavailable. Your question was saved, so you can try again shortly." };
      }
      console.error("AARA AI application error", error);
      return { answer: null, error: "AARA AI could not complete that answer. Please try again." };
    }
  });