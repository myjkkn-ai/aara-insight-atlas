import { createFileRoute, Link } from "@tanstack/react-router";
import { Edit3, Eye, ImagePlus, LoaderCircle, PackagePlus, Plus, Save, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { productDraftSchema, variantDraftSchema, type ProductDraftValues, type VariantDraftValues } from "@/lib/product-schema";

const productSearchSchema = z.object({
  upload: z.union([z.boolean(), z.string(), z.number()]).optional(),
  tab: z.string().default("products").catch("products"),
  q: z.string().default("").catch(""),
  category: z.string().default("all").catch("all"),
});

export const Route = createFileRoute("/_authenticated/entrepreneur/products")({
  validateSearch: productSearchSchema,
  head: () => ({ meta: [{ title: "Products | AARA INSIGHTS" }, { name: "description", content: "Upload and manage products in AARA INSIGHTS." }, { property: "og:title", content: "Products | AARA INSIGHTS" }, { property: "og:description", content: "Upload and manage products in AARA INSIGHTS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EntrepreneurProducts,
});

type Product = { id: string; name: string; category: string; description: string | null; expected_price: number | null; sku: string | null; inventory_quantity: number; low_stock_threshold: number; availability_status: string; listing_status: string; development_stage: string | null; target_customer: string | null; materials: string | null; features: string[]; research_objective: string | null };
type ProductImage = { id: string; product_id: string; storage_path: string; alt_text: string | null; sort_order: number; url: string | null };
type ProductVariant = { id: string; product_id: string; name: string; sku: string | null; price_adjustment: number; inventory_quantity: number };
type Shop = { id: string; name: string; location: string | null; contact_email: string | null; shop_phone: string | null };
type SelectedImage = { file: File; url: string };

const categories = ["Apparel", "Beauty", "Food & Beverage", "Home & Living", "Jewellery", "Lifestyle", "Textiles", "Other"] as const;
const emptyDraft = (): ProductDraftValues => ({ name: "", category: "", sku: "", description: "", expectedPrice: "", inventoryQuantity: "0", availabilityStatus: "in_stock", lowStockThreshold: "5", developmentStage: "Concept", targetCustomer: "", materials: "", features: "", researchObjective: "" });
const emptyVariant = (): VariantDraftValues => ({ name: "", sku: "", priceAdjustment: "", inventoryQuantity: "0" });
const imageLimit = 8;

function EntrepreneurProducts() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  const uploadOpen = search.upload === true || search.upload === "1" || search.upload === 1;
  const [products, setProducts] = useState<Product[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [shop, setShop] = useState<Shop | null>(null);
  const [draft, setDraft] = useState<ProductDraftValues>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [variantDraft, setVariantDraft] = useState<VariantDraftValues>(emptyVariant);
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const selectedImagesRef = useRef<SelectedImage[]>([]);
  const [showForm, setShowForm] = useState(uploadOpen);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { selectedImagesRef.current = selectedImages; }, [selectedImages]);
  useEffect(() => () => { selectedImagesRef.current.forEach((image) => URL.revokeObjectURL(image.url)); }, []);
  useEffect(() => { if (uploadOpen) setShowForm(true); }, [uploadOpen]);

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { await navigate({ to: "/auth", search: {} }); return; }
    const { data: business } = await supabase.from("businesses").select("id, name, location, contact_email, shop_phone").eq("owner_id", user.id).maybeSingle();
    if (!business) { await navigate({ to: "/entrepreneur/register" }); return; }
    setShop(business);
    const [{ data: productRows, error }, { data: imageRows }, { data: variantRows }] = await Promise.all([
      supabase.from("products").select("id, name, category, description, expected_price, sku, inventory_quantity, low_stock_threshold, availability_status, listing_status, development_stage, target_customer, materials, features, research_objective").eq("owner_id", user.id).order("created_at", { ascending: false }),
      supabase.from("product_images").select("id, product_id, storage_path, alt_text, sort_order").eq("owner_id", user.id).order("sort_order"),
      supabase.from("product_variants").select("id, product_id, name, sku, price_adjustment, inventory_quantity").eq("owner_id", user.id).order("created_at"),
    ]);
    if (error) toast.error(error.message);
    setProducts(productRows ?? []);
    setVariants(variantRows ?? []);
    const resolved = await Promise.all((imageRows ?? []).map(async (image) => {
      const { data } = await supabase.storage.from("product-images").createSignedUrl(image.storage_path, 3600);
      return { ...image, url: data?.signedUrl ?? null };
    }));
    setImages(resolved);
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  const filteredProducts = useMemo(() => {
    const needle = search.q.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesSearch = !needle || [product.name, product.category, product.description ?? ""].some((value) => value.toLocaleLowerCase().includes(needle));
      return matchesSearch && (search.category === "all" || product.category === search.category);
    });
  }, [products, search.category, search.q]);

  function updateDraft(key: keyof ProductDraftValues, value: string) { setDraft((current) => ({ ...current, [key]: value })); }
  function updateVariant(key: keyof VariantDraftValues, value: string) { setVariantDraft((current) => ({ ...current, [key]: value })); }
  function clearSelectedImages() { setSelectedImages((current) => { current.forEach((image) => URL.revokeObjectURL(image.url)); return []; }); }
  function beginCreate() { setEditingId(null); setDetailsId(null); setDraft(emptyDraft()); setVariantDraft(emptyVariant()); clearSelectedImages(); setShowPreview(false); setShowForm(true); void navigate({ search: (prev) => ({ ...prev, tab: "upload", upload: true }) }); }
  function beginEdit(product: Product) { setEditingId(product.id); setDetailsId(null); setDraft({ name: product.name, category: product.category, sku: product.sku ?? "", description: product.description ?? "", expectedPrice: product.expected_price === null ? "" : String(product.expected_price), inventoryQuantity: String(product.inventory_quantity), availabilityStatus: product.availability_status === "out_of_stock" ? "out_of_stock" : "in_stock", lowStockThreshold: String(product.low_stock_threshold), developmentStage: product.development_stage ?? "", targetCustomer: product.target_customer ?? "", materials: product.materials ?? "", features: product.features.join(", "), researchObjective: product.research_objective ?? "" }); setVariantDraft(emptyVariant()); clearSelectedImages(); setShowPreview(false); setShowForm(true); void navigate({ search: (prev) => ({ ...prev, tab: "upload", upload: true }) }); }
  function closeForm() { setShowForm(false); setShowPreview(false); setEditingId(null); clearSelectedImages(); setDraft(emptyDraft()); setVariantDraft(emptyVariant()); void navigate({ search: (prev) => ({ ...prev, tab: "products", upload: undefined }) }); }

  function selectImages(fileList: FileList | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    const existing = editingId ? images.filter((image) => image.product_id === editingId).length : 0;
    const invalid = incoming.find((file) => !file.type.match(/^image\/(jpeg|png|webp)$/) || file.size > 8 * 1024 * 1024);
    if (invalid) { toast.error("Use JPG, PNG, or WEBP images under 8 MB each."); return; }
    const available = imageLimit - existing - selectedImages.length;
    if (available <= 0) { toast.error(`Each product can have up to ${imageLimit} images.`); return; }
    const accepted = incoming.slice(0, available).map((file) => ({ file, url: URL.createObjectURL(file) }));
    if (accepted.length < incoming.length) toast.message(`Only ${available} more image${available === 1 ? "" : "s"} can be added.`);
    setSelectedImages((current) => [...current, ...accepted]);
  }

  async function uploadImages(files: File[], productId: string, userId: string) {
    if (!files.length) return true;
    setUploading(true);
    try {
      const startingOrder = images.filter((image) => image.product_id === productId).length;
      for (const [index, file] of files.entries()) {
        const extension = file.name.split(".").pop()?.toLowerCase() || "png";
        const storagePath = `${userId}/${productId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("product-images").upload(storagePath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        const { error: recordError } = await supabase.from("product_images").insert({ product_id: productId, owner_id: userId, storage_path: storagePath, alt_text: draft.name, sort_order: startingOrder + index });
        if (recordError) { await supabase.storage.from("product-images").remove([storagePath]); throw recordError; }
      }
      clearSelectedImages();
      return true;
    } catch (error) { toast.error(error instanceof Error ? error.message : "The product images could not be uploaded."); return false; } finally { setUploading(false); }
  }

  async function saveProduct(listingStatus: "draft" | "published") {
    if (!shop) return;
    const parsed = productDraftSchema.safeParse(draft);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the product details."); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const values = { name: parsed.data.name, category: parsed.data.category, sku: parsed.data.sku || null, description: parsed.data.description || null, expected_price: Number(parsed.data.expectedPrice), inventory_quantity: Number(parsed.data.inventoryQuantity), availability_status: parsed.data.availabilityStatus, listing_status: listingStatus, low_stock_threshold: Number(parsed.data.lowStockThreshold), development_stage: parsed.data.developmentStage || null, target_customer: parsed.data.targetCustomer || null, materials: parsed.data.materials || null, features: parsed.data.features.split(",").map((feature) => feature.trim()).filter(Boolean), research_objective: parsed.data.researchObjective || null };
    setSaving(true);
    const result = editingId ? await supabase.from("products").update(values).eq("id", editingId).eq("owner_id", user.id).select("id").single() : await supabase.from("products").insert({ ...values, owner_id: user.id, business_id: shop.id }).select("id").single();
    setSaving(false);
    if (result.error || !result.data) { toast.error(result.error?.message ?? "The product could not be saved."); return; }
    const productId = result.data.id;
    setEditingId(productId);
    const imagesSaved = await uploadImages(selectedImages.map((image) => image.file), productId, user.id);
    if (!imagesSaved) return;
    toast.success(listingStatus === "published" ? "Your product has been uploaded successfully!" : "Product saved as a draft.");
    await load();
  }

  async function removeImage(image: ProductImage) { if (!window.confirm("Remove this product image?")) return; const { error } = await supabase.storage.from("product-images").remove([image.storage_path]); if (error) { toast.error(error.message); return; } const { error: recordError } = await supabase.from("product_images").delete().eq("id", image.id); if (recordError) toast.error(recordError.message); else { toast.success("Product image removed."); await load(); } }
  async function addVariant() { if (!editingId) { toast.error("Save the product before adding a variation."); return; } const parsed = variantDraftSchema.safeParse(variantDraft); if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the variation details."); return; } const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const { error } = await supabase.from("product_variants").insert({ product_id: editingId, owner_id: user.id, name: parsed.data.name, sku: parsed.data.sku || null, price_adjustment: parsed.data.priceAdjustment ? Number(parsed.data.priceAdjustment) : 0, inventory_quantity: Number(parsed.data.inventoryQuantity) }); if (error) toast.error(error.message); else { setVariantDraft(emptyVariant()); toast.success("Variation added."); await load(); } }
  async function removeVariant(id: string) { if (!window.confirm("Remove this variation?")) return; const { error } = await supabase.from("product_variants").delete().eq("id", id); if (error) toast.error(error.message); else { toast.success("Variation removed."); await load(); } }
  async function deleteProduct(product: Product) { if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return; const paths = images.filter((image) => image.product_id === product.id).map((image) => image.storage_path); if (paths.length) { const { error } = await supabase.storage.from("product-images").remove(paths); if (error) { toast.error(error.message); return; } } const { error } = await supabase.from("products").delete().eq("id", product.id); if (error) toast.error(error.message); else { toast.success("Product deleted."); if (detailsId === product.id) setDetailsId(null); await load(); } }

  if (loading) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-primary" /></main>;
  const editingImages = images.filter((image) => image.product_id === editingId);
  const editingVariants = variants.filter((variant) => variant.product_id === editingId);
  const detailProduct = products.find((product) => product.id === detailsId) ?? null;
  const detailImage = images.find((image) => image.product_id === detailsId);
  const totalInventory = products.reduce((total, product) => total + product.inventory_quantity, 0) + variants.reduce((total, variant) => total + variant.inventory_quantity, 0);

  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell grid h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><Link to="/" className="truncate text-xl font-bold tracking-[0.12em] text-primary sm:text-2xl">AARA INSIGHTS</Link><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/shop">Dashboard</Link></Button></div></header><div className="page-shell py-10 sm:py-14"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Product management</p><h1 className="mt-3 text-5xl text-primary sm:text-6xl">Upload your products</h1><p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">Showcase your products and let customers discover what your shop offers.</p></div><Button type="button" onClick={beginCreate}><PackagePlus /> Upload product</Button></div><div className="mt-8 grid gap-4 sm:grid-cols-3"><Metric label="Products" value={String(products.length)} /><Metric label="Units tracked" value={String(totalInventory)} /><Metric label="Drafts" value={String(products.filter((product) => product.listing_status === "draft").length)} /></div>
    <div className="mt-10 flex border-b border-border"><Button type="button" variant={search.tab === "upload" ? "default" : "ghost"} className="rounded-b-none" onClick={beginCreate}>Upload Product</Button><Button type="button" variant={search.tab === "products" ? "default" : "ghost"} className="rounded-b-none" onClick={() => { setShowForm(false); void navigate({ search: (prev) => ({ ...prev, tab: "products", upload: undefined }) }); }}>My Products</Button></div>
    {showForm ? <section className="mt-8 border border-border bg-card p-5 sm:p-8"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{editingId ? "Edit product" : "New product"}</p><h2 className="mt-2 text-3xl text-primary">Product details</h2></div><Button type="button" variant="ghost" size="sm" onClick={closeForm}>Cancel</Button></div><div className="mt-7 grid gap-5 md:grid-cols-2"><Field label="Product Name"><Input value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} /></Field><Field label="Product Category"><Select value={draft.category} onValueChange={(value) => updateDraft("category", value)}><SelectTrigger aria-label="Product Category"><SelectValue placeholder="Select a category" /></SelectTrigger><SelectContent>{categories.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></Field><Field label="Product Price (₹)"><Input value={draft.expectedPrice} inputMode="decimal" onChange={(event) => updateDraft("expectedPrice", event.target.value)} placeholder="e.g. 1499" /></Field><Field label="Available Stock"><Input value={draft.inventoryQuantity} inputMode="numeric" onChange={(event) => updateDraft("inventoryQuantity", event.target.value.replace(/\D/g, ""))} /></Field><Field label="Product Availability"><Select value={draft.availabilityStatus} onValueChange={(value) => updateDraft("availabilityStatus", value)}><SelectTrigger aria-label="Product Availability"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="in_stock">In Stock</SelectItem><SelectItem value="out_of_stock">Out of Stock</SelectItem></SelectContent></Select></Field><Field label="SKU"><Input value={draft.sku} onChange={(event) => updateDraft("sku", event.target.value)} placeholder="Optional internal code" /></Field></div><Field label="Product Description"><Textarea className="mt-2 min-h-28" value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} /></Field>
      <section className="mt-8 border-t border-border pt-7"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Product images</p><Field label={`Upload up to ${imageLimit} JPG, JPEG, PNG, or WEBP images under 8 MB each`}><Input className="mt-4" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} onChange={(event) => { selectImages(event.target.files); event.currentTarget.value = ""; }} /></Field><p className="mt-2 text-xs text-muted-foreground">Images are previewed here and saved with your product when you upload or update it.</p><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{editingImages.map((image) => <ImageTile key={image.id} url={image.url} alt={image.alt_text ?? draft.name} onRemove={() => void removeImage(image)} />)}{selectedImages.map((image, index) => <ImageTile key={image.url} url={image.url} alt={`Selected image ${index + 1}`} label="Ready to upload" onRemove={() => setSelectedImages((current) => { URL.revokeObjectURL(current[index]?.url ?? ""); return current.filter((_, itemIndex) => itemIndex !== index); })} />)}</div></section>
      <section className="mt-8 border-t border-border pt-7"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Shop details</p><div className="mt-4 grid gap-5 md:grid-cols-2"><Field label="Shop Name"><Input value={shop?.name ?? ""} readOnly /></Field><Field label="Shop Location"><Input value={shop?.location ?? "Not set"} readOnly /></Field><Field label="Contact Information"><Input value={[shop?.contact_email, shop?.shop_phone].filter(Boolean).join(" · ") || "Not set"} readOnly /></Field></div></section><div className="mt-8 flex flex-wrap gap-3"><Button type="button" variant="outline" disabled={saving || uploading} onClick={() => void saveProduct("draft")}><Save /> Save as Draft</Button><Button type="button" variant="outline" onClick={() => setShowPreview((current) => !current)}><Eye /> Preview Product</Button><Button type="button" disabled={saving || uploading} onClick={() => void saveProduct("published")}>{saving || uploading ? <LoaderCircle className="animate-spin" /> : <PackagePlus />}{editingId ? "Update Product" : "Upload Product"}</Button></div>{showPreview ? <ProductPreview draft={draft} shopName={shop?.name ?? "Your shop"} imageUrl={selectedImages[0]?.url ?? editingImages[0]?.url ?? null} /> : null}
      {editingId ? <section className="mt-10 border-t border-border pt-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Variations & stock</p><div className="mt-4 grid gap-3 md:max-w-xl"><Input value={variantDraft.name} onChange={(event) => updateVariant("name", event.target.value)} placeholder="Variation name, e.g. Small / Red" /><Input value={variantDraft.sku} onChange={(event) => updateVariant("sku", event.target.value)} placeholder="Variation SKU (optional)" /><div className="grid grid-cols-2 gap-3"><Input value={variantDraft.priceAdjustment} inputMode="decimal" onChange={(event) => updateVariant("priceAdjustment", event.target.value)} placeholder="Price adjustment" /><Input value={variantDraft.inventoryQuantity} inputMode="numeric" onChange={(event) => updateVariant("inventoryQuantity", event.target.value.replace(/\D/g, ""))} placeholder="Units" /></div><Button type="button" variant="outline" onClick={() => void addVariant()}><Plus /> Add variation</Button></div><div className="mt-5 divide-y divide-border border-y border-border">{editingVariants.map((variant) => <div key={variant.id} className="flex items-center justify-between gap-3 py-3"><div><p className="font-medium text-primary">{variant.name}</p><p className="text-xs text-muted-foreground">{variant.inventory_quantity} units</p></div><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${variant.name}`} title="Remove variation" onClick={() => void removeVariant(variant.id)}><Trash2 /></Button></div>)}</div></section> : null}</section> : null}
    <section className="mt-10"><div className="grid gap-4 border-b border-border pb-5 lg:grid-cols-[minmax(0,1fr)_13rem]"><div><h2 className="text-3xl text-primary">My products</h2><p className="mt-2 text-sm text-muted-foreground">{filteredProducts.length} of {products.length} products shown</p></div><div className="flex gap-2"><div className="relative grow"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="Search products" className="pl-9" value={search.q} onChange={(event) => void navigate({ search: (prev) => ({ ...prev, q: event.target.value }) })} placeholder="Search products" /></div><Select value={search.category} onValueChange={(category) => void navigate({ search: (prev) => ({ ...prev, category }) })}><SelectTrigger aria-label="Filter by category" className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{categories.filter((category) => products.some((product) => product.category === category)).map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></div></div>
      {filteredProducts.length ? <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{filteredProducts.map((product) => <ProductCard key={product.id} product={product} image={images.find((image) => image.product_id === product.id)} onView={() => setDetailsId(product.id)} onEdit={() => beginEdit(product)} onDelete={() => void deleteProduct(product)} />)}</div> : <div className="py-14 text-center"><PackagePlus className="mx-auto size-7 text-gold" /><h3 className="mt-4 text-3xl text-primary">{products.length ? "No matching products" : "Start your product line"}</h3><p className="mt-3 text-sm text-muted-foreground">{products.length ? "Try a different search or category." : "Add your first product with real photos from your device."}</p>{products.length ? <Button className="mt-6" type="button" variant="outline" onClick={() => void navigate({ search: (prev) => ({ ...prev, q: "", category: "all" }) })}>Clear filters</Button> : <Button className="mt-6" type="button" onClick={beginCreate}><PackagePlus /> Upload Product</Button>}</div>}</section>
    {detailProduct ? <section className="mt-10 border border-gold bg-card p-5 sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Product details</p><h2 className="mt-2 text-3xl text-primary">{detailProduct.name}</h2></div><Button type="button" variant="ghost" size="icon" aria-label="Close product details" onClick={() => setDetailsId(null)}><X /></Button></div><div className="mt-6 grid gap-6 md:grid-cols-[12rem_minmax(0,1fr)]">{detailImage?.url ? <img src={detailImage.url} alt={detailImage.alt_text ?? detailProduct.name} width="192" height="192" className="aspect-square w-full object-cover" /> : <div className="grid aspect-square w-full place-items-center border border-border bg-background"><ImagePlus className="text-gold" /></div>}<div><p className="text-sm text-gold">{detailProduct.category} · {detailProduct.listing_status === "draft" ? "Draft" : "Published"}</p><p className="mt-3 text-2xl text-primary">₹{detailProduct.expected_price?.toLocaleString("en-IN") ?? "—"}</p><p className="mt-4 text-sm leading-6 text-muted-foreground">{detailProduct.description || "No description added."}</p><p className="mt-4 text-sm font-medium text-primary">{detailProduct.inventory_quantity} units · {detailProduct.availability_status === "in_stock" ? "In Stock" : "Out of Stock"}</p><div className="mt-6 flex flex-wrap gap-2"><Button type="button" onClick={() => beginEdit(detailProduct)}><Edit3 /> Edit Product</Button><Button type="button" variant="outline" onClick={() => beginEdit(detailProduct)}>Update Stock</Button><Button type="button" variant="outline" onClick={() => void deleteProduct(detailProduct)}><Trash2 /> Delete Product</Button></div></div></div></section> : null}
  </div></main>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="grid gap-2 text-sm font-medium text-foreground">{label}{children}</label>; }
function Metric({ label, value }: { label: string; value: string }) { return <section className="border border-border bg-card p-5"><p className="text-3xl text-primary">{value}</p><p className="mt-1 text-sm text-muted-foreground">{label}</p></section>; }
function ImageTile({ url, alt, label, onRemove }: { url: string | null; alt: string; label?: string; onRemove: () => void }) { return <figure className="relative overflow-hidden border border-border bg-background">{url ? <img className="aspect-square w-full object-cover" src={url} alt={alt} width="256" height="256" loading="lazy" /> : <div className="grid aspect-square place-items-center"><ImagePlus className="text-gold" /></div>}{label ? <figcaption className="absolute bottom-0 left-0 right-0 bg-primary/85 px-2 py-1 text-xs text-primary-foreground">{label}</figcaption> : null}<Button className="absolute right-2 top-2" type="button" variant="outline" size="icon" aria-label={`Remove ${alt}`} title="Remove image" onClick={onRemove}><Trash2 /></Button></figure>; }
function ProductCard({ product, image, onView, onEdit, onDelete }: { product: Product; image: ProductImage | undefined; onView: () => void; onEdit: () => void; onDelete: () => void }) { return <article className="overflow-hidden border border-border bg-card"><div className="bg-background">{image?.url ? <img className="aspect-square w-full object-cover" src={image.url} alt={image.alt_text ?? product.name} width="560" height="560" loading="lazy" /> : <div className="grid aspect-square place-items-center"><ImagePlus className="size-7 text-gold" /></div>}</div><div className="p-5"><div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h3 className="text-2xl text-primary">{product.name}</h3><span className="text-sm text-gold">{product.category}</span></div><p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">{product.description || "No description added."}</p><p className="mt-4 text-lg text-primary">₹{product.expected_price?.toLocaleString("en-IN") ?? "—"}</p><p className="mt-1 text-sm text-muted-foreground">{product.inventory_quantity} units · {product.availability_status === "in_stock" ? "In Stock" : "Out of Stock"}</p><p className="mt-1 text-xs font-medium uppercase tracking-wide text-gold">{product.listing_status === "draft" ? "Draft" : "Published"}</p><div className="mt-5 flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={onView}><Eye /> View Details</Button><Button type="button" variant="outline" size="sm" aria-label={`Edit ${product.name}`} onClick={onEdit}><Edit3 /> Edit</Button><Button type="button" variant="outline" size="sm" aria-label={`Delete ${product.name}`} onClick={onDelete}><Trash2 /> Delete</Button><Button type="button" variant="ghost" size="sm" aria-label={`Update stock for ${product.name}`} onClick={onEdit}>Update Stock</Button></div></div></article>; }
function ProductPreview({ draft, shopName, imageUrl }: { draft: ProductDraftValues; shopName: string; imageUrl: string | null }) { return <section className="mt-7 border border-gold bg-background p-5"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Product preview</p><div className="mt-4 grid gap-5 sm:grid-cols-[8rem_minmax(0,1fr)]">{imageUrl ? <img src={imageUrl} alt={draft.name || "Selected product"} width="128" height="128" className="aspect-square w-full object-cover" /> : <div className="grid aspect-square place-items-center border border-border"><ImagePlus className="text-gold" /></div>}<div><h3 className="text-3xl text-primary">{draft.name || "Your product name"}</h3><p className="mt-2 text-sm text-muted-foreground">{shopName} · {draft.category || "Category"}</p><p className="mt-4 text-xl text-primary">{draft.expectedPrice ? `₹${Number(draft.expectedPrice).toLocaleString("en-IN")}` : "Price to be set"}</p><p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{draft.description || "Your product description will appear here."}</p><p className="mt-4 text-sm font-medium text-primary">{draft.availabilityStatus === "in_stock" ? "In Stock" : "Out of Stock"}</p></div></div></section>; }
