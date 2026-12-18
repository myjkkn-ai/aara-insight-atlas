import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, MapPin, Package, Phone, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { recordShopVisit } from "@/lib/entrepreneur-dashboard.functions";
import { getPublicShopProducts } from "@/lib/public-shop-products.functions";
import { persistentVisitorKey } from "@/lib/visitor-key";

export const Route = createFileRoute("/shop/$slug")({
  head: ({ params }) => ({ meta: [{ title: "Shop on AARA INSIGHTS" }, { name: "description", content: `Explore ${params.slug} on AARA INSIGHTS.` }, { property: "og:title", content: "Shop on AARA INSIGHTS" }, { property: "og:description", content: "Explore a shop on AARA INSIGHTS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PublicShop,
});

type PublicShopData = { businessId: string; shopName: string; shopCategory: string; customCategory: string | null; shopDescription: string | null; location: string | null; district: string | null; state: string | null; publicContactEmail: string | null; publicShopPhone: string | null; logoUrl: string | null };
type PublicProduct = { id: string; name: string; category: string; description: string | null; expectedPrice: number | null; inventoryQuantity: number; availabilityStatus: string; imageUrl: string | null; imageAlt: string | null };

function PublicShop() {
  const { slug } = Route.useParams();
  const [shop, setShop] = useState<PublicShopData | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void getPublicShopProducts({ data: { slug } }).then((result) => {
      setShop(result.shop);
      setProducts(result.products);
      setLoaded(true);
      if (result.shop) void recordShopVisit({ data: { businessId: result.shop.businessId, visitorKey: persistentVisitorKey() } });
    });
  }, [slug]);

  if (!loaded) return <main className="grid min-h-screen place-items-center bg-background p-6"><p className="text-sm text-muted-foreground">Opening this shop…</p></main>;
  if (!shop) return <main className="grid min-h-screen place-items-center bg-background p-6 text-center"><div><Store className="mx-auto size-8 text-gold" /><h1 className="mt-4 text-4xl text-primary">This shop isn&apos;t available.</h1><Button asChild className="mt-6"><Link to="/">Visit AARA INSIGHTS</Link></Button></div></main>;

  const category = shop.shopCategory === "Other" ? shop.customCategory : shop.shopCategory;
  const location = [shop.location, shop.district, shop.state].filter(Boolean).join(", ");
  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell flex h-20 items-center"><Link to="/" className="text-2xl font-bold tracking-[0.12em] text-primary">AARA INSIGHTS</Link></div></header><section className="page-shell py-12 sm:py-20"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Discover on AARA INSIGHTS</p><div className="mt-5 grid gap-10 lg:grid-cols-[1fr_.7fr]"><div className="flex gap-5 sm:gap-7">{shop.logoUrl ? <img src={shop.logoUrl} alt={`${shop.shopName} logo`} fetchPriority="high" width="112" height="112" className="size-20 shrink-0 border border-gold object-cover sm:size-28" /> : <div className="grid size-20 shrink-0 place-items-center border border-gold bg-card sm:size-28"><Store className="size-8 text-gold" /></div>}<div className="min-w-0"><h1 className="text-5xl leading-none text-primary sm:text-7xl">{shop.shopName}</h1>{shop.shopDescription ? <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">{shop.shopDescription}</p> : <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">Explore this independent shop&apos;s published products on AARA INSIGHTS.</p>}{location ? <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0 text-gold" />{location}</p> : null}</div></div><aside className="border border-gold bg-card p-7"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Shop information</p><h2 className="mt-4 text-3xl text-primary">{category}</h2><div className="mt-5 grid gap-3 text-sm text-muted-foreground">{shop.publicContactEmail ? <a className="flex items-center gap-2 hover:text-primary" href={`mailto:${shop.publicContactEmail}`}><Mail className="size-4 text-gold" />{shop.publicContactEmail}</a> : null}{shop.publicShopPhone ? <a className="flex items-center gap-2 hover:text-primary" href={`tel:${shop.publicShopPhone.replace(/\s/g, "")}`}><Phone className="size-4 text-gold" />{shop.publicShopPhone}</a> : null}{!shop.publicContactEmail && !shop.publicShopPhone ? <p>Contact details will be added by the shop soon.</p> : null}</div></aside></div><section className="mt-14 border-t border-border pt-10"><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Shop products</p><h2 className="mt-2 text-4xl text-primary">Available from {shop.shopName}</h2></div><span className="text-sm text-muted-foreground">{products.length} listed</span></div>{products.length ? <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{products.map((product) => <article key={product.id} className="overflow-hidden border border-border bg-card"><Link to="/product/$productId" params={{ productId: product.id }} className="block focus:outline-hidden focus:ring-2 focus:ring-ring"><div className="aspect-square bg-secondary">{product.imageUrl ? <img src={product.imageUrl} alt={product.imageAlt ?? product.name} width="600" height="600" loading="lazy" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground"><Package className="size-7 text-gold" /></div>}</div><div className="p-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">{product.category}</p><h3 className="mt-2 text-2xl text-primary">{product.name}</h3><p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{product.description || "Product details coming soon."}</p><div className="mt-5 flex items-center justify-between gap-3"><span className="font-medium text-primary">{product.expectedPrice === null ? "Price on request" : `₹${product.expectedPrice.toLocaleString("en-IN")}`}</span><span className="text-xs text-muted-foreground">{product.availabilityStatus === "in_stock" && product.inventoryQuantity > 0 ? "In stock" : "Out of stock"}</span></div><span className="mt-5 inline-flex text-sm font-medium text-primary underline underline-offset-4">View product</span></div></Link></article>)}</div> : <p className="mt-6 text-sm text-muted-foreground">This shop has not listed products yet.</p>}</section></section></main>;
}