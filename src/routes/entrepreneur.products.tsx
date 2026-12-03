import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Edit3, LoaderCircle, PackagePlus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/entrepreneur/products")({
  head: () => ({
    meta: [
      { title: "Products | Aara Insights" },
      { name: "description", content: "Manage products and research readiness in Aara Insights." },
      { property: "og:title", content: "Products | Aara Insights" },
      { property: "og:description", content: "Manage products and research readiness in Aara Insights." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EntrepreneurProducts,
});

type Product = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  expected_price: number | null;
  development_stage: string | null;
  target_customer: string | null;
  materials: string | null;
  features: string[];
  research_objective: string | null;
};

type ProductDraft = {
  name: string;
  category: string;
  description: string | null;
  expected_price: string;
  development_stage: string | null;
  target_customer: string | null;
  materials: string | null;
  features: string[];
  research_objective: string | null;
};

const emptyDraft = (): ProductDraft => ({
  name: "",
  category: "",
  description: "",
  expected_price: "",
  development_stage: "Concept",
  target_customer: "",
  materials: "",
  features: [],
  research_objective: "",
});

function EntrepreneurProducts() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      await navigate({ to: "/auth" });
      return;
    }
    const { data: business } = await supabase.from("businesses").select("id").eq("owner_id", user.id).maybeSingle();
    if (!business) {
      await navigate({ to: "/entrepreneur/register" });
      return;
    }
    setBusinessId(business.id);
    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, description, expected_price, development_stage, target_customer, materials, features, research_objective")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setProducts(data ?? []);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  function updateDraft(key: keyof ProductDraft, value: ProductDraft[keyof ProductDraft]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function beginCreate() {
    setEditingId(null);
    setDraft(emptyDraft());
    setShowForm(true);
  }

  function beginEdit(product: Product) {
    setEditingId(product.id);
    setDraft({ ...product, expected_price: product.expected_price === null ? "" : String(product.expected_price) });
    setShowForm(true);
  }

  async function saveProduct() {
    if (!businessId) return;
    if (!draft.name.trim() || !draft.category.trim()) {
      toast.error("Add a product name and category.");
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const price = draft.expected_price.trim() ? Number(draft.expected_price) : null;
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      toast.error("Enter a valid expected price.");
      return;
    }
    const values = {
      name: draft.name.trim(),
      category: draft.category.trim(),
      description: draft.description?.trim() || null,
      expected_price: price,
      development_stage: draft.development_stage?.trim() || null,
      target_customer: draft.target_customer?.trim() || null,
      materials: draft.materials?.trim() || null,
      features: draft.features,
      research_objective: draft.research_objective?.trim() || null,
    };
    setSaving(true);
    const result = editingId
      ? await supabase.from("products").update(values).eq("id", editingId).eq("owner_id", user.id)
      : await supabase.from("products").insert({ ...values, owner_id: user.id, business_id: businessId });
    setSaving(false);
    if (result.error) {
      toast.error(result.error.message);
      return;
    }
    toast.success(editingId ? "Product updated." : "Product added.");
    setShowForm(false);
    setEditingId(null);
    setDraft(emptyDraft());
    await load();
  }

  async function deleteProduct(id: string) {
    if (!window.confirm("Remove this product? This cannot be undone.")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Product removed.");
    await load();
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-primary" /></main>;

  return <main className="min-h-screen bg-background">
    <header className="border-b border-border bg-card">
      <div className="page-shell flex h-20 items-center justify-between gap-4">
        <Link to="/" className="text-xl font-bold tracking-[0.12em] text-primary sm:text-2xl">AARA INSIGHTS</Link>
        <Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/shop"><ArrowLeft /> Dashboard</Link></Button>
      </div>
    </header>
    <div className="page-shell py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Product workspace</p>
          <h1 className="mt-3 text-5xl text-primary sm:text-6xl">Your product line</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">Keep each product’s positioning, price expectation, and research focus ready for your next customer study.</p>
        </div>
        <Button type="button" onClick={beginCreate}><PackagePlus /> Add product</Button>
      </div>

      {showForm ? <section className="mt-10 border border-border bg-card p-5 sm:p-8">
        <div className="flex items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{editingId ? "Edit product" : "New product"}</p><h2 className="mt-2 text-3xl text-primary">{editingId ? "Refine this product" : "Describe what you’re building"}</h2></div><Button type="button" variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</Button></div>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <Field label="Product name"><Input value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} /></Field>
          <Field label="Category"><Input value={draft.category} onChange={(event) => updateDraft("category", event.target.value)} placeholder="e.g. Apparel" /></Field>
          <Field label="Expected price"><Input value={draft.expected_price} onChange={(event) => updateDraft("expected_price", event.target.value)} inputMode="decimal" placeholder="e.g. 1499" /></Field>
          <Field label="Development stage"><Input value={draft.development_stage ?? ""} onChange={(event) => updateDraft("development_stage", event.target.value)} placeholder="e.g. Prototype" /></Field>
          <Field label="Target customer"><Input value={draft.target_customer ?? ""} onChange={(event) => updateDraft("target_customer", event.target.value)} /></Field>
          <Field label="Materials"><Input value={draft.materials ?? ""} onChange={(event) => updateDraft("materials", event.target.value)} /></Field>
          <Field label="Key features (comma separated)"><Input value={draft.features.join(", ")} onChange={(event) => updateDraft("features", event.target.value.split(",").map((feature) => feature.trim()).filter(Boolean))} /></Field>
          <Field label="Research objective"><Input value={draft.research_objective ?? ""} onChange={(event) => updateDraft("research_objective", event.target.value)} /></Field>
        </div>
        <Field label="Product description"><textarea className="mt-2 min-h-28 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring" value={draft.description ?? ""} onChange={(event) => updateDraft("description", event.target.value)} /></Field>
        <Button className="mt-6" type="button" disabled={saving} onClick={() => void saveProduct()}>{saving ? <LoaderCircle className="animate-spin" /> : <PackagePlus />}{editingId ? "Save changes" : "Add product"}</Button>
      </section> : null}

      <section className="mt-10">
        <div className="flex items-center justify-between border-b border-border pb-4"><h2 className="text-3xl text-primary">Products</h2><span className="text-sm text-muted-foreground">{products.length} total</span></div>
        {products.length ? <div className="divide-y divide-border">{products.map((product) => <article key={product.id} className="grid gap-5 py-6 md:grid-cols-[1fr_auto] md:items-center"><div><div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h3 className="text-2xl text-primary">{product.name}</h3><span className="text-sm text-gold">{product.category}</span></div><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{product.description || "No product description yet."}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"><span>{product.development_stage || "Stage not set"}</span>{product.expected_price !== null ? <span>Expected price: ₹{product.expected_price.toLocaleString("en-IN")}</span> : null}{product.target_customer ? <span>For {product.target_customer}</span> : null}</div></div><div className="flex gap-2"><Button type="button" variant="outline" size="icon" aria-label={`Edit ${product.name}`} title="Edit product" onClick={() => beginEdit(product)}><Edit3 /></Button><Button type="button" variant="outline" size="icon" aria-label={`Delete ${product.name}`} title="Delete product" onClick={() => void deleteProduct(product.id)}><Trash2 /></Button></div></article>)}</div> : <div className="py-14 text-center"><PackagePlus className="mx-auto size-7 text-gold" /><h2 className="mt-4 text-3xl text-primary">Start your product line</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Add the first product you want to validate with customers.</p><Button className="mt-6" type="button" onClick={beginCreate}><PackagePlus /> Add your first product</Button></div>}
      </section>
    </div>
  </main>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid gap-2 text-sm font-medium text-foreground">{label}{children}</label>;
}