import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Heart, LoaderCircle, LogOut, Search, ShoppingBag, Sparkles, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { getPersonalizedRecommendations } from "@/lib/customer-ai.functions";
import { getCustomerProductMedia } from "@/lib/customer-media.functions";
import { preferenceList, priceLabel, type CustomerProduct } from "@/lib/customer-portal";

export const Route = createFileRoute("/_authenticated/customer/home")({
  head: () => ({ meta: [{ title: "Discover products | Aara Insights" }, { name: "description", content: "Browse emerging products curated for your interests on Aara Insights." }, { property: "og:title", content: "Discover products | Aara Insights" }, { property: "og:description", content: "Browse emerging products curated for your interests on Aara Insights." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CustomerHome,
});

type ProductImage = { product_id: string; storage_path: string; alt_text: string | null; url: string | null };
type Shop = { business_id: string; shop_name: string };
const categories = ["All", "Apparel", "Beauty", "Food & Beverage", "Home & Living", "Jewellery", "Lifestyle", "Textiles"];

function CustomerHome() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<CustomerProduct[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [preferences, setPreferences] = useState<string[]>([]);
  const [recommendedIds, setRecommendedIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [personalizing, setPersonalizing] = useState(false);

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { await navigate({ to: "/auth" }); return; }
    const { data: profile } = await supabase.from("profiles").select("account_type, customer_preferences").eq("id", user.id).maybeSingle();
    if (profile?.account_type === "entrepreneur") { await navigate({ to: "/entrepreneur/shop" }); return; }
    const [{ data: productRows, error }, { data: wishlistRows }] = await Promise.all([
      supabase.from("products").select("id, name, category, description, expected_price, inventory_quantity, created_at, business_id").eq("listing_status", "published").eq("availability_status", "in_stock").gt("inventory_quantity", 0).order("created_at", { ascending: false }).limit(60),
      supabase.from("customer_wishlists").select("product_id").eq("customer_id", user.id),
    ]);
    if (error) toast.error(error.message);
    const rows = productRows ?? [];
    const businessIds = [...new Set(rows.map((product) => product.business_id))];
    const { data: shopRows } = businessIds.length ? await supabase.from("public_shop_profiles").select("business_id, shop_name").in("business_id", businessIds) : { data: [] as Shop[] };
    const mediaResult = rows.length ? await getCustomerProductMedia({ data: { productIds: rows.map((product) => product.id) } }) : { media: [] };
    const resolvedImages = mediaResult.media.map((image) => ({ product_id: image.productId, storage_path: image.storagePath, alt_text: image.altText, url: image.url }));
    setProducts(rows); setImages(resolvedImages); setShops(shopRows ?? []); setWishlist(new Set((wishlistRows ?? []).map((item) => item.product_id))); setPreferences(preferenceList(profile?.customer_preferences)); setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => products.filter((product) => (category === "All" || product.category === category) && `${product.name} ${product.description ?? ""} ${product.category}`.toLowerCase().includes(query.toLowerCase())), [products, category, query]);
  const newArrivals = products.slice(0, 8);
  const trending = [...products].sort((a, b) => b.inventory_quantity - a.inventory_quantity).slice(0, 4);
  const recommended = recommendedIds.map((id) => products.find((product) => product.id === id)).filter((product): product is CustomerProduct => Boolean(product));

  async function toggleWishlist(productId: string) {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const saved = wishlist.has(productId);
    const result = saved ? await supabase.from("customer_wishlists").delete().eq("customer_id", user.id).eq("product_id", productId) : await supabase.from("customer_wishlists").insert({ customer_id: user.id, product_id: productId });
    if (result.error) { toast.error(result.error.message); return; }
    setWishlist((current) => { const next = new Set(current); saved ? next.delete(productId) : next.add(productId); return next; });
  }

  async function personalize() {
    if (!products.length) return;
    setPersonalizing(true);
    try {
      const result = await getPersonalizedRecommendations({ data: { preferences, products: products.map(({ id, name, category: productCategory, description }) => ({ id, name, category: productCategory, description })) } });
      setRecommendedIds(result.productIds);
      if (!result.productIds.length) toast.message("Add interests in Profile to refine your picks.");
    } catch { toast.error("Personalised picks are unavailable right now."); } finally { setPersonalizing(false); }
  }

  const shopName = (businessId: string) => shops.find((shop) => shop.business_id === businessId)?.shop_name ?? "Independent entrepreneur";
  const cover = (productId: string) => images.find((image) => image.product_id === productId);
  if (loading) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-primary" /></main>;
  return <main className="min-h-screen bg-background"><CustomerHeader />
    <section className="border-b border-border bg-card"><div className="page-shell py-10 sm:py-14"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Customer discovery</p><div className="mt-3 flex flex-wrap items-end justify-between gap-5"><div><h1 className="text-5xl text-primary sm:text-6xl">Find your next favourite.</h1><p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground">Discover original products from independent entrepreneurs, selected around your taste.</p></div><Button asChild variant="outline"><Link to="/customer/preview" search={{ product: undefined }}><Sparkles /> Virtual preview</Link></Button></div><div className="relative mt-8 max-w-3xl"><Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gold" /><Input className="h-14 pl-12 text-base" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, categories, or materials" /></div></div></section>
    <section className="page-shell py-10"><div className="flex gap-2 overflow-x-auto pb-2">{categories.map((item) => <Button key={item} type="button" size="sm" variant={category === item ? "default" : "outline"} onClick={() => setCategory(item)}>{item}</Button>)}</div>
      <section className="mt-10"><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Made for you</p><h2 className="mt-2 text-4xl text-primary">Personalised picks</h2></div><Button type="button" variant="outline" disabled={personalizing} onClick={() => void personalize()}>{personalizing ? <LoaderCircle className="animate-spin" /> : <Sparkles />}{personalizing ? "Curating" : "Refresh picks"}</Button></div>{recommended.length ? <ProductGrid products={recommended} cover={cover} shopName={shopName} wishlist={wishlist} onWishlist={toggleWishlist} /> : <p className="mt-4 text-sm text-muted-foreground">Save your interests in Profile, then refresh your personalised selection.</p>}</section>
      <section className="mt-14"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Trending now</p><h2 className="mt-2 text-4xl text-primary">Popular discoveries</h2><ProductGrid products={trending} cover={cover} shopName={shopName} wishlist={wishlist} onWishlist={toggleWishlist} /></section>
      <section className="mt-14"><div className="flex items-baseline justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">New arrivals</p><h2 className="mt-2 text-4xl text-primary">Just added</h2></div><span className="text-sm text-muted-foreground">{newArrivals.length} products</span></div><ProductGrid products={newArrivals} cover={cover} shopName={shopName} wishlist={wishlist} onWishlist={toggleWishlist} /></section>
      <section className="mt-14 border-t border-border pt-8"><div className="flex items-baseline justify-between gap-4"><h2 className="text-4xl text-primary">All products</h2><span className="text-sm text-muted-foreground">{filtered.length} found</span></div><ProductGrid products={filtered} cover={cover} shopName={shopName} wishlist={wishlist} onWishlist={toggleWishlist} /></section>
    </section></main>;
}

export function CustomerHeader() { const navigate = useNavigate(); async function signOut() { await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); } return <header className="border-b border-border bg-card"><div className="page-shell flex h-20 items-center justify-between gap-3"><Link to="/customer/home" className="text-lg font-bold tracking-[0.12em] text-primary sm:text-2xl">AARA INSIGHTS</Link><nav className="flex items-center gap-1"><Button asChild variant="ghost" size="icon" aria-label="Wishlist" title="Wishlist"><Link to="/customer/dashboard"><Heart /></Link></Button><Button asChild variant="ghost" size="icon" aria-label="Cart" title="Cart"><Link to="/customer/cart"><ShoppingBag /></Link></Button><Button asChild variant="ghost" size="icon" aria-label="Profile and orders" title="Profile and orders"><Link to="/customer/dashboard"><UserRound /></Link></Button><Button type="button" variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={() => void signOut()}><LogOut /></Button></nav></div></header>; }

function ProductGrid({ products, cover, shopName, wishlist, onWishlist }: { products: CustomerProduct[]; cover: (id: string) => ProductImage | undefined; shopName: (id: string) => string; wishlist: Set<string>; onWishlist: (id: string) => Promise<void> }) { return <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{products.map((product) => { const image = cover(product.id); return <article key={product.id} className="group relative"><Link to="/customer/product/$productId" params={{ productId: product.id }} className="block"><div className="aspect-[.86] overflow-hidden border border-border bg-card">{image?.url ? <img className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" src={image.url} alt={image.alt_text ?? product.name} /> : <div className="grid h-full place-items-center text-sm text-muted-foreground">Image coming soon</div>}</div><p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-gold">{shopName(product.business_id)}</p><h3 className="mt-1 text-2xl text-primary">{product.name}</h3><p className="mt-1 text-sm text-muted-foreground">{product.category}</p><p className="mt-3 font-medium text-primary">{priceLabel(product.expected_price)}</p></Link><Button type="button" className="absolute right-2 top-2" variant="outline" size="icon" aria-label={`Save ${product.name}`} title={`Save ${product.name}`} onClick={() => void onWishlist(product.id)}><Heart className={wishlist.has(product.id) ? "fill-primary text-primary" : undefined} /></Button></article>; })}</div>; }
