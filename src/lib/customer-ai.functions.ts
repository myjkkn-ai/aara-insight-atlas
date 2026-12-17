import { createServerFn } from "@tanstack/react-start";
import { generateChatCompletion, editImage } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const recommendationInput = z.object({
  preferences: z.array(z.string().trim().min(1).max(60)).max(12),
  products: z.array(z.object({ id: z.string().uuid(), name: z.string().max(140), category: z.string().max(80), description: z.string().max(1000).nullable() })).min(1).max(30),
});

export const getPersonalizedRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => recommendationInput.parse(input))
  .handler(async ({ data }) => {
    const catalog = data.products.map((product) => `${product.id} | ${product.name} | ${product.category} | ${product.description ?? ""}`).join("\n");
    const response = await generateChatCompletion({
      model: "openai/gpt-6.1-sol",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You rank products for a shopper. Return JSON only in this exact form: {\"productIds\":[\"uuid\"]}. Include up to 6 IDs that best match the stated interests. Never invent an ID." },
        { role: "user", content: `Shopper interests: ${data.preferences.join(", ") || "No preferences provided"}\n\nCatalog:\n${catalog}` },
      ],
    });
    const content = response.choices[0]?.message.content;
    if (!content) return { productIds: [] as string[] };
    try {
      const parsed = z.object({ productIds: z.array(z.string().uuid()).max(6) }).parse(JSON.parse(content));
      const allowed = new Set(data.products.map((product) => product.id));
      return { productIds: parsed.productIds.filter((id) => allowed.has(id)) };
    } catch {
      return { productIds: [] as string[] };
    }
  });

const previewInput = z.object({ previewId: z.string().uuid() });

export const generateVirtualPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => previewInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: preview, error: previewError } = await context.supabase
      .from("virtual_previews")
      .select("id, product_id, source_image_path")
      .eq("id", data.previewId)
      .eq("customer_id", context.userId)
      .single();
    if (previewError || !preview) throw new Error("Preview request not found.");

    const [{ data: product, error: productError }, { data: productImage }] = await Promise.all([
      context.supabase.from("products").select("name, description").eq("id", preview.product_id).single(),
      context.supabase.from("product_images").select("storage_path").eq("product_id", preview.product_id).order("sort_order").limit(1).maybeSingle(),
    ]);
    if (productError || !product || !productImage) throw new Error("A product image is required before a preview can be created.");

    const [{ data: sourceFile, error: sourceError }, { data: productFile, error: productImageError }] = await Promise.all([
      context.supabase.storage.from("customer-uploads").download(preview.source_image_path),
      context.supabase.storage.from("product-images").download(productImage.storage_path),
    ]);
    if (sourceError || !sourceFile || productImageError || !productFile) throw new Error("The selected images are unavailable.");

    const result = await editImage({
      model: "openai/gpt-image-2.5-sunburst",
      image: [sourceFile, productFile],
      prompt: `Create a realistic virtual product preview. Keep the person from the first photo recognisable and preserve their pose, face, body shape, skin tone, and surrounding scene. Integrate the product shown in the second image (${product.name}) naturally as it would realistically appear on the person. Do not add text, watermarks, logos, or extra products. Product details: ${product.description ?? ""}`,
      size: "1024x1536",
      quality: "medium",
      output_format: "webp",
    });
    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) throw new Error("The preview service did not return an image.");
    const decoded = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    const outputPath = `${context.userId}/previews/${preview.id}.webp`;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: uploadError } = await supabaseAdmin.storage.from("customer-uploads").upload(outputPath, decoded, { contentType: "image/webp", upsert: true });
    if (uploadError) throw new Error("The generated preview could not be saved.");
    const { error: updateError } = await context.supabase.from("virtual_previews").update({ preview_image_path: outputPath, status: "completed", completed_at: new Date().toISOString(), error_message: null }).eq("id", preview.id);
    if (updateError) throw new Error("The generated preview could not be recorded.");
    const { data: urlData } = await context.supabase.storage.from("customer-uploads").createSignedUrl(outputPath, 60 * 60);
    return { url: urlData?.signedUrl ?? null };
  });
