import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const shopSlugSchema = z.object({ slug: z.string().trim().min(1).max(160) });

type PublicProduct = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  expectedPrice: number | null;
  inventoryQuantity: number;
  imageUrl: string | null;
  imageAlt: string | null;
};

export const getPublicShopProducts = createServerFn({ method: "GET" })
  .inputValidator((input) => shopSlugSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: shop, error: shopError } = await supabaseAdmin
      .from("public_shop_profiles")
      .select("business_id")
      .eq("shop_slug", data.slug)
      .maybeSingle();
    if (shopError || !shop) return { products: [] as PublicProduct[] };

    const { data: products, error: productError } = await supabaseAdmin
      .from("products")
      .select("id, name, category, description, expected_price, inventory_quantity")
      .eq("business_id", shop.business_id)
      .eq("listing_status", "published")
      .eq("availability_status", "in_stock")
      .order("created_at", { ascending: false });
    if (productError || !products?.length) return { products: [] as PublicProduct[] };

    const productIds = products.map((product) => product.id);
    const { data: images } = await supabaseAdmin
      .from("product_images")
      .select("product_id, storage_path, alt_text, sort_order")
      .in("product_id", productIds)
      .order("sort_order");
    const firstImageByProduct = new Map((images ?? []).map((image) => [image.product_id, image]));

    const productsWithMedia = await Promise.all(products.map(async (product) => {
      const image = firstImageByProduct.get(product.id);
      if (!image) return { id: product.id, name: product.name, category: product.category, description: product.description, expectedPrice: product.expected_price, inventoryQuantity: product.inventory_quantity, imageUrl: null, imageAlt: null };
      const { data: signed } = await supabaseAdmin.storage.from("product-images").createSignedUrl(image.storage_path, 300);
      return { id: product.id, name: product.name, category: product.category, description: product.description, expectedPrice: product.expected_price, inventoryQuantity: product.inventory_quantity, imageUrl: signed?.signedUrl ?? null, imageAlt: image.alt_text };
    }));
    return { products: productsWithMedia };
  });
