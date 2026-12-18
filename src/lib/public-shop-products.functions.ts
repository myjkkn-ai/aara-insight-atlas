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
  availabilityStatus: "in_stock" | "out_of_stock";
  imageUrl: string | null;
  imageAlt: string | null;
};

type PublicShop = {
  businessId: string;
  shopName: string;
  shopCategory: string;
  customCategory: string | null;
  shopDescription: string | null;
  location: string | null;
  district: string | null;
  state: string | null;
  publicContactEmail: string | null;
  publicShopPhone: string | null;
  logoUrl: string | null;
};

const productIdSchema = z.object({ productId: z.string().uuid() });

async function getShopAndProducts(slug: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: shop, error: shopError } = await supabaseAdmin
    .from("public_shop_profiles")
    .select("business_id, shop_name, shop_category, custom_category, shop_description, shop_logo_path, location, district, state, public_contact_email, public_shop_phone")
    .eq("shop_slug", slug)
    .maybeSingle();
  if (shopError || !shop) return { shop: null, products: [] as PublicProduct[] };

  const { data: logo } = shop.shop_logo_path
    ? await supabaseAdmin.storage.from("shop-logos").createSignedUrl(shop.shop_logo_path, 300)
    : { data: null };
  const publicShop: PublicShop = {
    businessId: shop.business_id,
    shopName: shop.shop_name,
    shopCategory: shop.shop_category,
    customCategory: shop.custom_category,
    shopDescription: shop.shop_description,
    location: shop.location,
    district: shop.district,
    state: shop.state,
    publicContactEmail: shop.public_contact_email,
    publicShopPhone: shop.public_shop_phone,
    logoUrl: logo?.signedUrl ?? null,
  };

  const { data: products, error: productError } = await supabaseAdmin
    .from("products")
    .select("id, name, category, description, expected_price, inventory_quantity, availability_status")
    .eq("business_id", shop.business_id)
    .eq("listing_status", "published")
    .order("created_at", { ascending: false });
  if (productError || !products?.length) return { shop: publicShop, products: [] as PublicProduct[] };

  const productIds = products.map((product) => product.id);
  const { data: images } = await supabaseAdmin
    .from("product_images")
    .select("product_id, storage_path, alt_text, sort_order")
    .in("product_id", productIds)
    .order("sort_order");
  const firstImageByProduct = new Map((images ?? []).map((image) => [image.product_id, image]));

  const productsWithMedia = await Promise.all(products.map(async (product) => {
    const image = firstImageByProduct.get(product.id);
    if (!image) return { id: product.id, name: product.name, category: product.category, description: product.description, expectedPrice: product.expected_price, inventoryQuantity: product.inventory_quantity, availabilityStatus: product.availability_status === "out_of_stock" ? "out_of_stock" : "in_stock", imageUrl: null, imageAlt: null };
    const { data: signed } = await supabaseAdmin.storage.from("product-images").createSignedUrl(image.storage_path, 300);
    return { id: product.id, name: product.name, category: product.category, description: product.description, expectedPrice: product.expected_price, inventoryQuantity: product.inventory_quantity, availabilityStatus: product.availability_status === "out_of_stock" ? "out_of_stock" : "in_stock", imageUrl: signed?.signedUrl ?? null, imageAlt: image.alt_text };
  }));
  return { shop: publicShop, products: productsWithMedia };
}

export const getPublicShopProducts = createServerFn({ method: "GET" })
  .inputValidator((input) => shopSlugSchema.parse(input))
  .handler(({ data }) => getShopAndProducts(data.slug));

export const getPublicProduct = createServerFn({ method: "GET" })
  .inputValidator((input) => productIdSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: product } = await supabaseAdmin
      .from("products")
      .select("id, business_id, name, category, description, expected_price, inventory_quantity, availability_status, materials, features")
      .eq("id", data.productId)
      .eq("listing_status", "published")
      .maybeSingle();
    if (!product) return { product: null, shop: null, images: [] as Array<{ url: string; altText: string | null }> };

    const [{ data: shop }, { data: imageRows }] = await Promise.all([
      supabaseAdmin.from("public_shop_profiles").select("shop_name, shop_slug, shop_description").eq("business_id", product.business_id).maybeSingle(),
      supabaseAdmin.from("product_images").select("storage_path, alt_text").eq("product_id", product.id).order("sort_order"),
    ]);
    if (!shop) return { product: null, shop: null, images: [] as Array<{ url: string; altText: string | null }> };
    const images = await Promise.all((imageRows ?? []).map(async (image) => {
      const { data: signed } = await supabaseAdmin.storage.from("product-images").createSignedUrl(image.storage_path, 300);
      return signed?.signedUrl ? { url: signed.signedUrl, altText: image.alt_text } : null;
    }));
    return {
      product: { id: product.id, businessId: product.business_id, name: product.name, category: product.category, description: product.description, expectedPrice: product.expected_price, inventoryQuantity: product.inventory_quantity, availabilityStatus: product.availability_status === "out_of_stock" ? "out_of_stock" : "in_stock", materials: product.materials, features: product.features },
      shop: { shopName: shop.shop_name, shopSlug: shop.shop_slug, shopDescription: shop.shop_description },
      images: images.filter((image): image is NonNullable<typeof image> => image !== null),
    };
  });
