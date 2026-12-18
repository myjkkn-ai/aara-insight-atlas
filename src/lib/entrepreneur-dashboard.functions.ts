import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const shopVisitInput = z.object({
  businessId: z.string().uuid(),
  visitorKey: z.string().uuid(),
});

const productVisitInput = z.object({
  productId: z.string().uuid(),
  visitorKey: z.string().uuid(),
});

export const recordShopVisit = createServerFn({ method: "POST" })
  .inputValidator((input) => shopVisitInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: shop } = await supabaseAdmin
      .from("public_shop_profiles")
      .select("business_id")
      .eq("business_id", data.businessId)
      .eq("registration_status", "active")
      .maybeSingle();

    if (!shop) return { recorded: false };

    const { error } = await supabaseAdmin
      .from("shop_visits")
      .upsert({ business_id: data.businessId, visitor_key: data.visitorKey }, { onConflict: "business_id,visitor_key,visit_date", ignoreDuplicates: true });

    if (error) throw new Error("Visit recording is unavailable.");
    return { recorded: true };
  });

export const recordProductVisit = createServerFn({ method: "POST" })
  .inputValidator((input) => productVisitInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: product } = await supabaseAdmin
      .from("products")
      .select("id, business_id")
      .eq("id", data.productId)
      .eq("listing_status", "published")
      .eq("availability_status", "in_stock")
      .maybeSingle();

    if (!product) return { recorded: false };

    const { error } = await supabaseAdmin
      .from("product_views")
      .upsert({ business_id: product.business_id, product_id: product.id, visitor_key: data.visitorKey }, { onConflict: "product_id,visitor_key,view_date", ignoreDuplicates: true });

    if (error) throw new Error("Product view recording is unavailable.");
    return { recorded: true };
  });