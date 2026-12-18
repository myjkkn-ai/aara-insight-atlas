import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MapPin, Package, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { recordProductVisit } from "@/lib/entrepreneur-dashboard.functions";
import { getPublicProduct } from "@/lib/public-shop-products.functions";
import { persistentVisitorKey } from "@/lib/visitor-key";

export const Route = createFileRoute("/product/$productId")({
  head: () => ({ meta: [{ title: "Product details | AARA INSIGHTS" }, { name: "description", content: "Explore a product from an independent shop on AARA INSIGHTS." }, { property: "og:title", content: "Product details | AARA INSIGHTS" }, { property: "og:description", content: "Explore a product from an independent shop on AARA INSIGHTS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PublicProductDetails,
});

type Product = { id: string; businessId: string; name: string; category: string; description: string | null; expectedPrice: number | null; inventoryQuantity: number; availabilityStatus: string; materials: string | null; features: string[] };
type Shop = { shopName: string; shopSlug: string; shopDescription: string | null };
type Image = { url: string; altText: string | null };

function PublicProductDetails() {
  const { productId } = Route.useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [images, setImages] = useState<Image[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void getPublicProduct({ data: { productId } }).then((result) => {
      setProduct(result.product);
      setShop(result.shop);
      setImages(result.images);
      setLoaded(true);
      if (result.product) void recordProductVisit({ data: { productId: result.product.id, visitorKey: persistentVisitorKey() } });
    });
  }, [productId]);

  if (!loaded) return <main className="grid min-h-screen place-items-center bg-background p-6"><p className="text-sm text-muted-foreground">Opening product details…</p></main>;
  if (!product || !shop) return <main className="grid min-h-screen place-items-center bg-background p-6 text-center"><div><Package className="mx-auto size-8 text-gold" /><h1 className="mt-4 text-4xl text-primary">This product isn&apos;t available.</h1><Button asChild className="mt-6"><Link to="/">Visit AARA INSIGHTS</Link></Button></div></main>;
  const inStock = product.availabilityStatus === "in_stock" && product.inventoryQuantity > 0;

  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell flex h-20 items-center"><Link to="/" className="text-2xl font-bold tracking-[0.12em] text-primary">AARA INSIGHTS</Link></div></header><section className="page-shell py-8 sm:py-12"><Button asChild variant="ghost" size="sm"><Link to="/shop/$slug" params={{ slug: shop.shopSlug }}><ArrowLeft /> Back to {shop.shopName}</Link></Button><div className="mt-7 grid gap-8 lg:grid-cols-[1.1fr_.9fr]"><div className="grid gap-4 sm:grid-cols-2">{images.length ? images.map((image, index) => <img key={image.url} className={`aspect-square w-full border border-border object-cover ${index === 0 ? "sm:col-span-2" : ""}`} src={image.url} alt={image.altText ?? product.name} width="800" height="800" {...(index === 0 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} />) : <div className="grid aspect-square place-items-center border border-border bg-card text-sm text-muted-foreground sm:col-span-2"><Package className="size-8 text-gold" /></div>}</div><section><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{shop.shopName}</p><h1 className="mt-3 text-5xl text-primary">{product.name}</h1><p className="mt-3 text-sm text-muted-foreground">{product.category}</p><p className="mt-6 text-3xl text-primary">{product.expectedPrice === null ? "Price on request" : `₹${product.expectedPrice.toLocaleString("en-IN")}`}</p><p className="mt-4 text-sm font-medium text-primary">{inStock ? `${product.inventoryQuantity} available · In stock` : "Currently out of stock"}</p><p className="mt-6 text-base leading-7 text-muted-foreground">{product.description || "The shop has not added a full product description yet."}</p>{product.materials ? <p className="mt-5 text-sm text-muted-foreground"><span className="font-medium text-foreground">Materials:</span> {product.materials}</p> : null}{product.features.length ? <div className="mt-5 flex flex-wrap gap-2">{product.features.map((feature) => <span key={feature} className="border border-border bg-card px-3 py-1 text-sm text-muted-foreground">{feature}</span>)}</div> : null}<div className="mt-10 border-t border-border pt-6"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">About this shop</p><div className="mt-3 flex items-start gap-3"><Store className="mt-1 size-5 shrink-0 text-gold" /><div><h2 className="text-2xl text-primary">{shop.shopName}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{shop.shopDescription || "Discover more products from this independent shop."}</p><Button asChild className="mt-4" variant="link"><Link to="/shop/$slug" params={{ slug: shop.shopSlug }}><MapPin /> Visit shop storefront</Link></Button></div></div></div></section></div></section></main>;
}