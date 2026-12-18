import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Edit3, ImagePlus, LoaderCircle, PackagePlus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { productDraftSchema, variantDraftSchema, type ProductDraftValues, type VariantDraftValues } from "@/lib/product-schema";

export const Route = createFileRoute("/_authenticated/entrepreneur/products")({
  validateSearch: (search: Record<string, unknown>): { upload?: true } => search["upload"] === true || search["upload"] === "1" ? { upload: true } : {},
  head: () => ({
    meta: [
      { title: "Products | Aara Insights" },
      { name: "description", content: "Manage products, variations, inventory, and product images in Aara Insights." },
      { property: "og:title", content: "Products | Aara Insights" },
      { property: "og:description", content: "Manage products, variations, inventory, and product images in Aara Insights." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EntrepreneurProducts,
});

type Product = {
  id: string; name: string; category: string; description: string | null; expected_price: number | null; development_stage: string | null;
  target_customer: string | null; materials: string | null; features: string[]; research_objective: string | null; sku: string | null;
  inventory_quantity: number; low_stock_threshold: number;
};
type ProductImage = { id: string; product_id: string; storage_path: string; alt_text: string | null; sort_order: number; url: string | null };
type ProductVariant = { id: string; product_id: string; name: string; sku: string | null; price_adjustment: number; inventory_quantity: number };

const categories = ["Apparel", "Beauty", "Food & Beverage", "Home & Living", "Jewellery", "Lifestyle", "Textiles", "Other"] as const;
const emptyDraft = (): ProductDraftValues => ({ name: "", category: "", sku: "", description: "", expectedPrice: "", inventoryQuantity: "0", lowStockThreshold: "5", developmentStage: "Concept", targetCustomer: "", materials: "", features: "", researchObjective: "" });
const emptyVariant = (): VariantDraftValues => ({ name: "", sku: "", priceAdjustment: "", inventoryQuantity: "0" });

function EntrepreneurProducts() {
  const navigate = useNavigate();
  const { upload } = Route.useSearch();
  const [products, setProducts] = useState<Product[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [shopName, setShopName] = useState("");
  const [draft, setDraft] = useState<ProductDraftValues>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [variantDraft, setVariantDraft] = useState<VariantDraftValues>(emptyVariant);
  const [showForm, setShowForm] = useState<boolean>(Boolean(upload));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { await navigate({ to: "/auth" }); return; }
    const { data: business } = await supabase.from("businesses").select("id, name").eq("owner_id", user.id).maybeSingle();
    if (!business) { await navigate({ to: "/entrepreneur/register" }); return; }
    setBusinessId(business.id);
    setShopName(business.name);
    const [{ data: productRows, error }, { data: imageRows }, { data: variantRows }] = await Promise.all([
      supabase.from("products").select("id, name, category, description, expected_price, development_stage, target_customer, materials, features, research_objective, sku, inventory_quantity, low_stock_threshold").eq("owner_id", user.id).order("created_at", { ascending: false }),
      supabase.from("product_images").select("id, product_id, storage_path, alt_text, sort_order").eq("owner_id", user.id).order("sort_order"),
      supabase.from("product_variants").select("id, product_id, name, sku, price_adjustment, inventory_quantity").eq("owner_id", user.id).order("created_at"),
    ]);
    if (error) toast.error(error.message);
    setProducts(productRows ?? []);
    setVariants(variantRows ?? []);
    const resolvedImages = await Promise.all((imageRows ?? []).map(async (image) => {
      const { data } = await supabase.storage.from("product-images").createSignedUrl(image.storage_path, 60 * 60);
      return { ...image, url: data?.signedUrl ?? null };
    }));
    setImages(resolvedImages);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  function updateDraft(key: keyof ProductDraftValues, value: string) { setDraft((current) => ({ ...current, [key]: value })); }
  function updateVariant(key: keyof VariantDraftValues, value: string) { setVariantDraft((current) => ({ ...current, [key]: value })); }
  function beginCreate() { setEditingId(null); setDraft(emptyDraft()); setVariantDraft(emptyVariant()); setShowForm(true); }
  function beginEdit(product: Product) {
    setEditingId(product.id);
    setDraft({ name: product.name, category: product.category, sku: product.sku ?? "", description: product.description ?? "", expectedPrice: product.expected_price === null ? "" : String(product.expected_price), inventoryQuantity: String(product.inventory_quantity), lowStockThreshold: String(product.low_stock_threshold), developmentStage: product.development_stage ?? "", targetCustomer: product.target_customer ?? "", materials: product.materials ?? "", features: product.features.join(", "), researchObjective: product.research_objective ?? "" });
    setVariantDraft(emptyVariant()); setShowForm(true);
  }
  function closeForm() { setShowForm(false); setEditingId(null); setDraft(emptyDraft()); setVariantDraft(emptyVariant()); }

  async function saveProduct() {
    if (!businessId) return;
    const parsed = productDraftSchema.safeParse(draft);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the product details."); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const values = {
      name: parsed.data.name.trim(), category: parsed.data.category.trim(), sku: parsed.data.sku.trim() || null, description: parsed.data.description.trim() || null,
      expected_price: parsed.data.expectedPrice.trim() ? Number(parsed.data.expectedPrice) : null, inventory_quantity: Number(parsed.data.inventoryQuantity),
      low_stock_threshold: Number(parsed.data.lowStockThreshold), development_stage: parsed.data.developmentStage.trim() || null,
      target_customer: parsed.data.targetCustomer.trim() || null, materials: parsed.data.materials.trim() || null,
      features: parsed.data.features.split(",").map((feature) => feature.trim()).filter(Boolean), research_objective: parsed.data.researchObjective.trim() || null,
    };
    setSaving(true);
    if (editingId) {
      const { error } = await supabase.from("products").update(values).eq("id", editingId).eq("owner_id", user.id);
      setSaving(false);
      if (error) { toast.error(error.message); return; }
      toast.success("Product updated."); await load(); return;
    }
    const { data, error } = await supabase.from("products").insert({ ...values, owner_id: user.id, business_id: businessId }).select("id").single();
    setSaving(false);
    if (error || !data) { toast.error(error?.message ?? "The product could not be added."); return; }
    setEditingId(data.id); toast.success("Product added. You can now add images and variations."); await load();
  }

  async function uploadImages(fileList: FileList | null) {
    if (!fileList || !editingId) { toast.error("Upload the product details before adding images."); return; }
    const files = Array.from(fileList).slice(0, 8);
    if (!files.length) return;
    const invalidFile = files.find((file) => !file.type.match(/^image\/(jpeg|png|webp)$/) || file.size > 8 * 1024 * 1024);
    if (invalidFile) { toast.error("Use up to 8 JPG, PNG, or WEBP images under 8 MB each."); return; }
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    setUploading(true);
    try {
      const startingOrder = images.filter((image) => image.product_id === editingId).length;
      for (const [index, file] of files.entries()) {
        const extension = file.name.split(".").pop()?.toLowerCase() || "png";
        const storagePath = `${user.id}/${editingId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("product-images").upload(storagePath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        const { error: recordError } = await supabase.from("product_images").insert({ product_id: editingId, owner_id: user.id, storage_path: storagePath, alt_text: draft.name, sort_order: startingOrder + index });
        if (recordError) { await supabase.storage.from("product-images").remove([storagePath]); throw recordError; }
      }
      toast.success(`${files.length} product image${files.length === 1 ? "" : "s"} uploaded.`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The product images could not be uploaded.");
    } finally { setUploading(false); }
  }

  async function removeImage(image: ProductImage) {
    if (!window.confirm("Remove this product image?")) return;
    const { error } = await supabase.storage.from("product-images").remove([image.storage_path]);
    if (error) { toast.error(error.message); return; }
    const { error: recordError } = await supabase.from("product_images").delete().eq("id", image.id);
    if (recordError) { toast.error(recordError.message); return; }
    toast.success("Product image removed."); await load();
  }

  async function addVariant() {
    if (!editingId) { toast.error("Save the product before adding a variation."); return; }
    const parsed = variantDraftSchema.safeParse(variantDraft);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the variation details."); return; }
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const { error } = await supabase.from("product_variants").insert({ product_id: editingId, owner_id: user.id, name: parsed.data.name.trim(), sku: parsed.data.sku.trim() || null, price_adjustment: parsed.data.priceAdjustment.trim() ? Number(parsed.data.priceAdjustment) : 0, inventory_quantity: Number(parsed.data.inventoryQuantity) });
    if (error) { toast.error(error.message); return; }
    setVariantDraft(emptyVariant()); toast.success("Variation added."); await load();
  }

  async function removeVariant(id: string) {
    if (!window.confirm("Remove this variation?")) return;
    const { error } = await supabase.from("product_variants").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Variation removed."); await load();
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Remove ${product.name}? This cannot be undone.`)) return;
    const productImages = images.filter((image) => image.product_id === product.id);
    if (productImages.length) {
      const { error: storageError } = await supabase.storage.from("product-images").remove(productImages.map((image) => image.storage_path));
      if (storageError) { toast.error(storageError.message); return; }
    }
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Product removed."); await load();
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-primary" /></main>;
  const editingImages = images.filter((image) => image.product_id === editingId);
  const editingVariants = variants.filter((variant) => variant.product_id === editingId);
  const totalInventory = products.reduce((total, product) => total + product.inventory_quantity, 0) + variants.reduce((total, variant) => total + variant.inventory_quantity, 0);
  const lowStock = products.filter((product) => product.inventory_quantity <= product.low_stock_threshold).length;

  return <main className="min-h-screen bg-background">
    <header className="border-b border-border bg-card"><div className="page-shell flex h-20 items-center justify-between gap-4"><Link to="/" className="text-xl font-bold tracking-[0.12em] text-primary sm:text-2xl">AARA INSIGHTS</Link><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/shop"><ArrowLeft /> Dashboard</Link></Button></div></header>
    <div className="page-shell py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Product management</p><h1 className="mt-3 text-5xl text-primary sm:text-6xl">Your product line</h1><p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">Maintain product details, pricing, images, variations, and inventory in one private workspace.</p></div><Button type="button" onClick={beginCreate}><PackagePlus /> Upload product</Button></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3"><Metric label="Products" value={String(products.length)} /><Metric label="Units tracked" value={String(totalInventory)} /><Metric label="Low-stock products" value={String(lowStock)} /></div>
      {showForm ? <section className="mt-10 border border-border bg-card p-5 sm:p-8"><div className="flex items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{editingId ? "Edit product" : "New product"}</p><h2 className="mt-2 text-3xl text-primary">{editingId ? "Refine this product" : "Upload a product"}</h2></div><Button type="button" variant="ghost" size="sm" onClick={closeForm}>Cancel</Button></div>
        <div className="mt-7 grid gap-5 md:grid-cols-2"><Field label="Shop name"><Input value={shopName} readOnly aria-readonly="true" /></Field><Field label="Product name"><Input value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} /></Field><Field label="Category"><Select value={draft.category} onValueChange={(value) => updateDraft("category", value)}><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger><SelectContent>{categories.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></Field><Field label="SKU"><Input value={draft.sku} onChange={(event) => updateDraft("sku", event.target.value)} placeholder="Optional internal code" /></Field><Field label="Selling price"><Input value={draft.expectedPrice} onChange={(event) => updateDraft("expectedPrice", event.target.value)} inputMode="decimal" placeholder="e.g. 1499" /></Field><Field label="Available inventory"><Input value={draft.inventoryQuantity} onChange={(event) => updateDraft("inventoryQuantity", event.target.value.replace(/\D/g, ""))} inputMode="numeric" /></Field><Field label="Low-stock alert at"><Input value={draft.lowStockThreshold} onChange={(event) => updateDraft("lowStockThreshold", event.target.value.replace(/\D/g, ""))} inputMode="numeric" /></Field><Field label="Development stage"><Input value={draft.developmentStage} onChange={(event) => updateDraft("developmentStage", event.target.value)} placeholder="e.g. Prototype" /></Field><Field label="Target customer"><Input value={draft.targetCustomer} onChange={(event) => updateDraft("targetCustomer", event.target.value)} /></Field><Field label="Materials"><Input value={draft.materials} onChange={(event) => updateDraft("materials", event.target.value)} /></Field><Field label="Key features"><Input value={draft.features} onChange={(event) => updateDraft("features", event.target.value)} placeholder="Comma-separated" /></Field><Field label="Research objective"><Input value={draft.researchObjective} onChange={(event) => updateDraft("researchObjective", event.target.value)} /></Field></div><Field label="Product description"><Textarea className="mt-2 min-h-28" value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} /></Field><Button className="mt-6" type="button" disabled={saving} onClick={() => void saveProduct()}>{saving ? <LoaderCircle className="animate-spin" /> : <PackagePlus />}{editingId ? "Save changes" : "Upload Product"}</Button>
        {editingId ? <div className="mt-10 grid gap-8 border-t border-border pt-8 lg:grid-cols-2"><section><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Product images</p><h3 className="mt-2 text-3xl text-primary">Visual references</h3><Field label="Add up to 8 JPG, PNG, or WEBP images under 8 MB each"><Input className="mt-4" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} onChange={(event) => { void uploadImages(event.target.files); event.currentTarget.value = ""; }} /></Field>{uploading ? <p className="mt-3 text-sm text-muted-foreground">Uploading image…</p> : null}<div className="mt-5 grid grid-cols-2 gap-3">{editingImages.map((image) => <figure key={image.id} className="relative overflow-hidden border border-border bg-background"><img className="aspect-square w-full object-cover" src={image.url ?? ""} alt={image.alt_text ?? draft.name} /><Button className="absolute right-2 top-2" type="button" variant="outline" size="icon" aria-label="Remove product image" title="Remove product image" onClick={() => void removeImage(image)}><Trash2 /></Button></figure>)}</div></section><section><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Variations</p><h3 className="mt-2 text-3xl text-primary">Options & stock</h3><div className="mt-5 grid gap-3"><Input value={variantDraft.name} onChange={(event) => updateVariant("name", event.target.value)} placeholder="Variation name, e.g. Small / Red" /><Input value={variantDraft.sku} onChange={(event) => updateVariant("sku", event.target.value)} placeholder="Variation SKU (optional)" /><div className="grid grid-cols-2 gap-3"><Input value={variantDraft.priceAdjustment} onChange={(event) => updateVariant("priceAdjustment", event.target.value)} placeholder="Price adjustment" inputMode="decimal" /><Input value={variantDraft.inventoryQuantity} onChange={(event) => updateVariant("inventoryQuantity", event.target.value.replace(/\D/g, ""))} placeholder="Units" inputMode="numeric" /></div><Button type="button" variant="outline" onClick={() => void addVariant()}><Plus /> Add variation</Button></div><div className="mt-5 divide-y divide-border border-y border-border">{editingVariants.map((variant) => <div key={variant.id} className="flex items-center justify-between gap-3 py-3"><div><p className="font-medium text-primary">{variant.name}</p><p className="text-xs text-muted-foreground">{variant.sku || "No SKU"} · {variant.inventory_quantity} units · {variant.price_adjustment === 0 ? "Base price" : `${variant.price_adjustment > 0 ? "+" : ""}₹${variant.price_adjustment}`}</p></div><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${variant.name}`} title="Remove variation" onClick={() => void removeVariant(variant.id)}><Trash2 /></Button></div>)}</div></section></div> : null}
      </section> : null}
      <section className="mt-10"><div className="flex items-center justify-between border-b border-border pb-4"><h2 className="text-3xl text-primary">Products</h2><span className="text-sm text-muted-foreground">{products.length} total</span></div>{products.length ? <div className="divide-y divide-border">{products.map((product) => { const cover = images.find((image) => image.product_id === product.id); const productVariants = variants.filter((variant) => variant.product_id === product.id); return <article key={product.id} className="grid gap-5 py-6 sm:grid-cols-[7rem_1fr_auto] sm:items-center">{cover?.url ? <img className="aspect-square w-28 object-cover" src={cover.url} alt={cover.alt_text ?? product.name} /> : <div className="grid aspect-square w-28 place-items-center border border-border bg-card"><ImagePlus className="text-gold" /></div>}<div><div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h3 className="text-2xl text-primary">{product.name}</h3><span className="text-sm text-gold">{product.category}</span></div><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{product.description || "No product description yet."}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"><span>{product.expected_price !== null ? `₹${product.expected_price.toLocaleString("en-IN")}` : "Price not set"}</span><span>{product.inventory_quantity} base units</span><span>{productVariants.length} variations</span>{product.inventory_quantity <= product.low_stock_threshold ? <span className="font-medium text-destructive">Low stock</span> : null}</div></div><div className="flex gap-2"><Button type="button" variant="outline" size="icon" aria-label={`Edit ${product.name}`} title="Edit product" onClick={() => beginEdit(product)}><Edit3 /></Button><Button type="button" variant="outline" size="icon" aria-label={`Delete ${product.name}`} title="Delete product" onClick={() => void deleteProduct(product)}><Trash2 /></Button></div></article>; })}</div> : <div className="py-14 text-center"><PackagePlus className="mx-auto size-7 text-gold" /><h2 className="mt-4 text-3xl text-primary">Start your product line</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Add the first product you want to manage.</p><Button className="mt-6" type="button" onClick={beginCreate}><PackagePlus /> Upload your first product</Button></div>}</section>
    </div>
  </main>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="grid gap-2 text-sm font-medium text-foreground">{label}{children}</label>; }
function Metric({ label, value }: { label: string; value: string }) { return <section className="border border-border bg-card p-5"><p className="text-3xl text-primary">{value}</p><p className="mt-1 text-sm text-muted-foreground">{label}</p></section>; }