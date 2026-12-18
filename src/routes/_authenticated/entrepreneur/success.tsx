import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { QrCodeCard } from "@/components/qr-code-card";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/entrepreneur/success")({
  validateSearch: (search: Record<string, unknown>) => ({ shop: typeof search["shop"] === "string" ? search["shop"] : "" }),
  head: () => ({ meta: [{ title: "Shop connected | AARA INSIGHTS" }, { name: "description", content: "Your AARA INSIGHTS shop identity is ready to share." }, { property: "og:title", content: "Shop connected | AARA INSIGHTS" }, { property: "og:description", content: "Your AARA INSIGHTS shop identity is ready to share." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EntrepreneurSuccess,
});

type Shop = { id: string; name: string; category: string; shop_code: string | null; shop_slug: string | null; employee_count: number };

function EntrepreneurSuccess() {
  const { shop: shopId } = Route.useSearch();
  const navigate = useNavigate();
  const [shop, setShop] = useState<Shop | null>(null);

  useEffect(() => { void (async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { await navigate({ to: "/auth" }); return; }
    const { data } = await supabase.from("businesses").select("id, name, category, shop_code, shop_slug, employee_count").eq("id", shopId).eq("owner_id", user.id).maybeSingle();
    if (!data) { await navigate({ to: "/entrepreneur/shop" }); return; }
    setShop(data);
  })(); }, [navigate, shopId]);

  if (!shop?.shop_slug) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-primary" /></main>;
  const shopUrl = `${window.location.origin}/entrepreneur/products?upload=1&shop=${encodeURIComponent(shop.shop_code ?? shop.id)}`;
  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell flex h-20 items-center"><Link to="/" className="text-2xl font-bold tracking-[0.12em] text-primary">AARA INSIGHTS</Link></div></header><section className="page-shell py-12 sm:py-16"><div className="max-w-3xl"><CheckCircle2 className="size-9 text-gold" /><p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-gold">Shop registration complete</p><h1 className="mt-3 text-5xl text-primary sm:text-6xl">Your Shop Is Now Connected to AARA INSIGHTS!</h1><p className="mt-5 text-lg leading-8 text-muted-foreground">Your digital shop identity has been created successfully. Share your AARA INSIGHTS QR code with customers to help them discover your business.</p></div><div className="mt-10 grid gap-4 sm:grid-cols-3"><Detail label="Shop ID" value={shop.shop_code ?? "Preparing"} /><Detail label="Category" value={shop.category} /><Detail label="Registered employees" value={String(shop.employee_count)} /></div><div className="mt-8"><QrCodeCard shopName={shop.name} shopUrl={shopUrl} /></div><div className="mt-8 flex flex-wrap gap-3"><Button asChild><Link to="/shop/$slug" params={{ slug: shop.shop_slug }}>View My Shop</Link></Button><Button asChild variant="outline"><Link to="/entrepreneur/shop">Go to Entrepreneur Dashboard</Link></Button></div></section></main>;
}
function Detail({ label, value }: { label: string; value: string }) { return <section className="border border-border bg-card p-5"><p className="text-xs font-bold uppercase tracking-[0.12em] text-gold">{label}</p><p className="mt-2 text-xl font-semibold text-primary">{value}</p></section>; }