import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const mediaInput = z.object({ productIds: z.array(z.string().uuid()).min(1).max(60) });

export const getCustomerProductMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => mediaInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: visibleProducts, error: productError } = await context.supabase
      .from("products")
      .select("id")
      .in("id", data.productIds);
    if (productError) throw new Error("Product media is unavailable.");

    const productIds = visibleProducts.map((product) => product.id);
    if (!productIds.length) return { media: [] as Array<{ productId: string; storagePath: string; altText: string | null; url: string }> };

    const { data: imageRows, error: imageError } = await context.supabase
      .from("product_images")
      .select("product_id, storage_path, alt_text")
      .in("product_id", productIds)
      .order("sort_order");
    if (imageError) throw new Error("Product media is unavailable.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const media = await Promise.all((imageRows ?? []).map(async (image) => {
      const { data: signedUrl, error: signedUrlError } = await supabaseAdmin.storage.from("product-images").createSignedUrl(image.storage_path, 300);
      if (signedUrlError || !signedUrl?.signedUrl) return null;
      return { productId: image.product_id, storagePath: image.storage_path, altText: image.alt_text, url: signedUrl.signedUrl };
    }));
    return { media: media.filter((image): image is NonNullable<typeof image> => image !== null) };
  });