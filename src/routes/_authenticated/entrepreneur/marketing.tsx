import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, LoaderCircle, PencilLine, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { askBusinessAssistant } from "@/lib/business-intelligence.functions";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/_authenticated/entrepreneur/marketing")({
  head: () => ({ meta: [{ title: "Marketing assistant | AARA INSIGHTS" }, { name: "description", content: "Create and save evidence-aware marketing drafts for your AARA INSIGHTS shop." }, { property: "og:title", content: "Marketing assistant | AARA INSIGHTS" }, { property: "og:description", content: "Create and save evidence-aware marketing drafts for your AARA INSIGHTS shop." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: MarketingAssistant,
});

type Shop = { id: string; name: string };
type Product = { id: string; name: string; category: string };
type Draft = { id: string; format: string; content: string; generated_with_ai: boolean; created_at: string };
const formats = [
  ["product_description", "Product description"], ["instagram_caption", "Instagram caption"], ["promotion", "Promotional content"], ["festival_offer", "Festival offer"], ["campaign_idea", "Campaign idea"], ["hashtags", "Hashtags"], ["engagement_message", "Customer message"],
] as const;

function MarketingAssistant() {
  const askAara = useServerFn(askBusinessAssistant);
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [format, setFormat] = useState<string>("instagram_caption");
  const [productId, setProductId] = useState("none");
  const [content, setContent] = useState("");
  const [aiAssisted, setAiAssisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    const { data: business, error: businessError } = await supabase.from("businesses").select("id, name").eq("owner_id", user.id).maybeSingle();
    if (businessError || !business) { toast.error("Your shop could not be loaded."); setLoading(false); return; }
    const [productResult, draftResult] = await Promise.all([
      supabase.from("products").select("id, name, category").eq("business_id", business.id).order("name"),
      supabase.from("business_marketing_drafts").select("id, format, content, generated_with_ai, created_at").eq("business_id", business.id).order("created_at", { ascending: false }),
    ]);
    if (productResult.error || draftResult.error) toast.error("Some marketing data is unavailable right now.");
    setShop(business); setProducts(productResult.data ?? []); setDrafts(draftResult.data ?? []); setLoading(false);
  }

  useEffect(() => { void load(); }, []);
  const formatLabel = formats.find(([value]) => value === format)?.[1] ?? "Marketing draft";

  async function generate() {
    const selected = products.find((product) => product.id === productId);
    setGenerating(true);
    const productContext = selected ? ` for ${selected.name} in the ${selected.category} category` : " for my shop";
    const result = await askAara({ data: { question: `Create an editable ${formatLabel.toLowerCase()}${productContext}. Use only product identity and the shop evidence provided. Do not invent discounts, product materials, customer outcomes, competitor facts, availability, pricing, or external trends. Make it clear and ready for the owner to edit.` } });
    if (result.error || !result.answer) toast.error(result.error ?? "AARA AI could not prepare a draft."); else { setContent(result.answer); setAiAssisted(true); toast.success("AARA AI prepared an editable draft."); }
    setGenerating(false);
  }
  async function saveDraft() {
    if (!shop || !content.trim()) { toast.error("Write or generate content before saving a draft."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }
    const { error } = await supabase.from("business_marketing_drafts").insert({ business_id: shop.id, owner_id: user.id, product_id: productId === "none" ? null : productId, format, content: content.trim(), generated_with_ai: aiAssisted });
    if (error) toast.error("The marketing draft could not be saved."); else { toast.success("Marketing draft saved."); setContent(""); setAiAssisted(false); await load(); }
    setSaving(false);
  }
  async function deleteDraft(id: string) {
    const { error } = await supabase.from("business_marketing_drafts").delete().eq("id", id);
    if (error) toast.error("The marketing draft could not be removed."); else { toast.success("Marketing draft removed."); await load(); }
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-gold" /></main>;
  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><Link to="/" className="truncate text-xl font-bold tracking-[0.12em] text-primary sm:text-2xl">AARA INSIGHTS</Link><nav className="flex flex-wrap justify-end gap-1"><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/shop">Overview</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/operations">Operations</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/intelligence"><Sparkles /> AI Intelligence</Link></Button></nav></div></header><div className="page-shell py-10 sm:py-14"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">AI marketing assistant</p><div className="mt-3 max-w-3xl"><h1 className="text-5xl text-primary">Create drafts you can make your own.</h1><p className="mt-4 leading-7 text-muted-foreground">AARA AI uses your shop’s private context. It does not invent offers, product facts, customer results, competitor claims or external trends. Review and edit every draft before sharing it.</p></div>
    <section className="mt-10 grid gap-8 xl:grid-cols-[1.1fr_.9fr]"><section className="border border-gold bg-card p-5 sm:p-7"><div className="flex items-center gap-3"><div className="grid size-10 place-items-center bg-primary text-primary-foreground"><Bot className="size-5" /></div><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Draft workspace</p><h2 className="mt-1 text-3xl text-primary">{shop?.name ?? "Your shop"}</h2></div></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-medium">Format<Select value={format} onValueChange={setFormat}><SelectTrigger aria-label="Marketing format"><SelectValue /></SelectTrigger><SelectContent>{formats.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></label><label className="grid gap-2 text-sm font-medium">Product (optional)<Select value={productId} onValueChange={setProductId}><SelectTrigger aria-label="Marketing product"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Shop-wide message</SelectItem>{products.map((product) => <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>)}</SelectContent></Select></label></div><div className="mt-5 flex flex-wrap gap-2"><Button type="button" disabled={generating} onClick={() => void generate()}>{generating ? <LoaderCircle className="animate-spin" /> : <Sparkles />} Generate editable draft</Button><Button type="button" variant="outline" onClick={() => { setContent(""); setAiAssisted(false); }}><PencilLine /> Start from scratch</Button></div><Textarea aria-label="Marketing draft content" className="mt-5 min-h-72" placeholder="Generate a draft, then revise the content in your own voice…" value={content} onChange={(event) => setContent(event.target.value)} /><div className="mt-4 flex flex-wrap gap-2"><Button type="button" disabled={saving || !content.trim()} onClick={() => void saveDraft()}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />} Save draft</Button><p className="self-center text-xs text-muted-foreground">Saved drafts remain private to your shop.</p></div></section><aside className="border border-border bg-card p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Safe content guide</p><h2 className="mt-2 text-3xl text-primary">What AARA will and will not claim</h2><ul className="mt-6 space-y-3 text-sm leading-6 text-muted-foreground"><li>• Uses your shop and selected product context.</li><li>• Keeps outside-market claims marked unavailable without a verified source.</li><li>• Leaves price, stock, outcomes and offers for you to confirm.</li><li>• Saves only content you explicitly choose to save.</li></ul></aside></section>
    <section className="mt-10 border-t border-border pt-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Saved marketing drafts</p><h2 className="mt-2 text-4xl text-primary">Your editable library</h2><div className="mt-6 grid gap-4 lg:grid-cols-2">{drafts.map((draft) => <article key={draft.id} className="border border-border bg-card p-5"><div className="flex items-start justify-between gap-4"><p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">{draft.format.replaceAll("_", " ")}</p><Button type="button" size="icon" variant="ghost" aria-label={`Delete marketing draft ${draft.id}`} onClick={() => void deleteDraft(draft.id)}><Trash2 /></Button></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-foreground">{draft.content}</p><p className="mt-4 text-xs text-muted-foreground">{draft.generated_with_ai ? "AI-assisted" : "Owner-written"} · {new Date(draft.created_at).toLocaleDateString("en-IN")}</p></article>)}</div>{!drafts.length && <p className="mt-6 border-y border-border py-7 text-sm text-muted-foreground">No drafts saved yet. Generate or write one above, then save it when it is ready to review.</p>}</section>
  </div></main>;
}