import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, CircleAlert, Download, Landmark, LoaderCircle, PackageSearch, Plus, Printer, Sparkles, Target, Trash2, TrendingUp, WalletCards } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getBusinessIntelligence } from "@/lib/business-intelligence.functions";
import { toCsv } from "@/lib/report-export";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/_authenticated/entrepreneur/operations")({
  head: () => ({ meta: [{ title: "Operations centre | AARA INSIGHTS" }, { name: "description", content: "Manage inventory, expenses, alerts, growth tasks and reports for your AARA INSIGHTS shop." }, { property: "og:title", content: "Operations centre | AARA INSIGHTS" }, { property: "og:description", content: "Manage inventory, expenses, alerts, growth tasks and reports for your AARA INSIGHTS shop." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EntrepreneurOperations,
});

type Shop = { id: string; name: string };
type Product = { id: string; name: string; inventory_quantity: number; low_stock_threshold: number; availability_status: string };
type Expense = { id: string; product_id: string | null; category: string; amount: number; occurred_on: string; notes: string | null };
type GrowthTask = { id: string; title: string; detail: string | null; horizon_days: number; target: string | null; due_date: string | null; is_completed: boolean };
type Notification = { id: string; title: string; detail: string; type: string; is_read: boolean; created_at: string };

const expenseCategories = ["material", "manufacturing", "packaging", "delivery", "marketing", "other"] as const;
const newExpense = { productId: "none", category: "material", amount: "", occurredOn: new Date().toISOString().slice(0, 10), notes: "" };
const newTask = { title: "", detail: "", horizon: "30", target: "", dueDate: "" };

function EntrepreneurOperations() {
  const fetchIntelligence = useServerFn(getBusinessIntelligence);
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [tasks, setTasks] = useState<GrowthTask[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [intelligence, setIntelligence] = useState<Awaited<ReturnType<typeof fetchIntelligence>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expenseForm, setExpenseForm] = useState(newExpense);
  const [taskForm, setTaskForm] = useState(newTask);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    const { data: business, error: businessError } = await supabase.from("businesses").select("id, name").eq("owner_id", user.id).maybeSingle();
    if (businessError || !business) { toast.error("Your shop could not be loaded."); setLoading(false); return; }
    const [productResult, expenseResult, taskResult, notificationResult, summary] = await Promise.all([
      supabase.from("products").select("id, name, inventory_quantity, low_stock_threshold, availability_status").eq("business_id", business.id).order("name"),
      supabase.from("business_expenses").select("id, product_id, category, amount, occurred_on, notes").eq("business_id", business.id).order("occurred_on", { ascending: false }),
      supabase.from("business_growth_tasks").select("id, title, detail, horizon_days, target, due_date, is_completed").eq("business_id", business.id).order("is_completed").order("due_date"),
      supabase.from("business_notifications").select("id, title, detail, type, is_read, created_at").eq("business_id", business.id).order("created_at", { ascending: false }).limit(20),
      fetchIntelligence({ data: { days: 30 } }),
    ]);
    if (productResult.error || expenseResult.error || taskResult.error || notificationResult.error) toast.error("Some operations data is unavailable right now.");
    setShop(business); setProducts(productResult.data ?? []); setExpenses(expenseResult.data ?? []); setTasks(taskResult.data ?? []); setNotifications(notificationResult.data ?? []); setIntelligence(summary);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);
  const lowStock = useMemo(() => products.filter((product) => product.availability_status === "in_stock" && product.inventory_quantity <= product.low_stock_threshold), [products]);
  const incompleteTasks = tasks.filter((task) => !task.is_completed).length;
  const completedTasks = tasks.filter((task) => task.is_completed).length;
  const health = intelligence && (intelligence.totals.orderCount > 0 || intelligence.totals.productViews > 0 || products.length > 0) ? Math.round((Math.min(30, products.length * 5) + Math.min(25, intelligence.totals.orderCount * 5) + Math.min(20, intelligence.totals.productViews * 2) + Math.max(0, 25 - lowStock.length * 10))) : null;
  const reportHref = expenses.length ? `data:text/csv;charset=utf-8,${encodeURIComponent(toCsv(expenses.map((expense) => ({ date: expense.occurred_on, category: expense.category, amount: expense.amount, notes: expense.notes ?? "" }))))}` : null;

  async function addExpense(event: React.FormEvent) {
    event.preventDefault();
    if (!shop) return;
    const amount = Number(expenseForm.amount);
    if (!Number.isFinite(amount) || amount < 0) { toast.error("Enter a valid expense amount."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }
    const { error } = await supabase.from("business_expenses").insert({ business_id: shop.id, owner_id: user.id, product_id: expenseForm.productId === "none" ? null : expenseForm.productId, category: expenseForm.category, amount, occurred_on: expenseForm.occurredOn, notes: expenseForm.notes.trim() || null });
    if (error) toast.error("The expense could not be saved."); else { toast.success("Expense recorded."); setExpenseForm(newExpense); setExpenseOpen(false); await load(); }
    setSaving(false);
  }
  async function addTask(event: React.FormEvent) {
    event.preventDefault();
    if (!shop || !taskForm.title.trim()) { toast.error("Add a clear growth task title."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }
    const { error } = await supabase.from("business_growth_tasks").insert({ business_id: shop.id, owner_id: user.id, title: taskForm.title.trim(), detail: taskForm.detail.trim() || null, horizon_days: Number(taskForm.horizon), target: taskForm.target.trim() || null, due_date: taskForm.dueDate || null });
    if (error) toast.error("The growth task could not be saved."); else { toast.success("Growth task added."); setTaskForm(newTask); setTaskOpen(false); await load(); }
    setSaving(false);
  }
  async function toggleTask(task: GrowthTask) {
    const { error } = await supabase.from("business_growth_tasks").update({ is_completed: !task.is_completed, completed_at: task.is_completed ? null : new Date().toISOString() }).eq("id", task.id);
    if (error) toast.error("The task could not be updated."); else await load();
  }
  async function markNotificationRead(notification: Notification) {
    const { error } = await supabase.from("business_notifications").update({ is_read: true, read_at: new Date().toISOString() }).eq("id", notification.id);
    if (error) toast.error("The alert could not be updated."); else await load();
  }
  async function deleteExpense(expenseId: string) {
    const { error } = await supabase.from("business_expenses").delete().eq("id", expenseId);
    if (error) toast.error("The expense could not be removed."); else { toast.success("Expense removed."); await load(); }
  }
  async function deleteTask(taskId: string) {
    const { error } = await supabase.from("business_growth_tasks").delete().eq("id", taskId);
    if (error) toast.error("The growth task could not be removed."); else { toast.success("Growth task removed."); await load(); }
  }
  if (loading) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-gold" /></main>;
  if (!shop || !intelligence) return <main className="grid min-h-screen place-items-center bg-background px-5 text-center"><div><CircleAlert className="mx-auto size-7 text-gold" /><h1 className="mt-4 text-3xl text-primary">Your operations centre is unavailable</h1><p className="mt-2 text-sm text-muted-foreground">Refresh the page to try again. No substitute figures have been shown.</p></div></main>;

  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><Link to="/" className="truncate text-xl font-bold tracking-[0.12em] text-primary sm:text-2xl">AARA INSIGHTS</Link><nav className="flex flex-wrap justify-end gap-1"><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/shop">Overview</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/products" search={{ tab: "products", q: "", category: "all" }}>My products</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/intelligence"><Sparkles /> AI Intelligence</Link></Button></nav></div></header><div className="page-shell py-10 sm:py-14"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Business operations centre</p><div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-5xl text-primary">Run {shop.name} with clarity.</h1><p className="mt-3 max-w-2xl leading-7 text-muted-foreground">Inventory, recorded costs, growth actions and alerts are scoped to your shop. Revenue, expenses and estimated net result are always shown separately.</p></div><div className="flex flex-wrap gap-2">{reportHref ? <a className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground" href={reportHref} download="aara-insights-financial-report.csv">Download expense CSV <Download className="size-4" /></a> : <Button type="button" variant="outline" disabled><Download /> Add an expense to export</Button>}<Button type="button" variant="outline" onClick={() => window.print()}><Printer /> Print / save PDF</Button></div></div>
    <section className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><Metric icon={Landmark} label="Recorded revenue" value={`₹${intelligence.totals.revenue.toLocaleString("en-IN")}`} note="Non-cancelled orders · 30 days" /><Metric icon={WalletCards} label="Recorded expenses" value={`₹${intelligence.totals.expenses.toLocaleString("en-IN")}`} note="Costs entered by you · 30 days" /><Metric icon={TrendingUp} label="Estimated net result" value={`₹${intelligence.totals.estimatedNetProfit.toLocaleString("en-IN")}`} note="Revenue minus recorded expenses" /><Metric icon={PackageSearch} label="Low-stock products" value={String(lowStock.length)} note="At or below threshold" /><Metric icon={Target} label="Growth tasks" value={`${completedTasks}/${tasks.length}`} note={`${incompleteTasks} remaining`} /></section>
    <section className="mt-10 grid gap-8 xl:grid-cols-[1.05fr_.95fr]"><section id="inventory" className="border-t border-border pt-8"><SectionTitle eyebrow="Inventory intelligence" title="Stock that needs attention" /><div className="mt-6 overflow-x-auto border-y border-border"><table className="min-w-full text-left text-sm"><thead className="border-b border-border text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"><tr><th className="p-4">Product</th><th className="p-4">Available</th><th className="p-4">Threshold</th><th className="p-4">Status</th></tr></thead><tbody>{products.map((product) => <tr key={product.id} className="border-b border-border last:border-0"><td className="p-4 font-medium text-primary">{product.name}</td><td className="p-4">{product.inventory_quantity}</td><td className="p-4">{product.low_stock_threshold}</td><td className="p-4"><span className={product.inventory_quantity <= product.low_stock_threshold ? "text-destructive" : "text-foreground"}>{product.inventory_quantity <= product.low_stock_threshold ? "Restock attention" : product.availability_status.replaceAll("_", " ")}</span></td></tr>)}</tbody></table></div>{!products.length && <Empty text="Add products to begin tracking inventory." />}</section><section id="alerts" className="border-t border-border pt-8"><SectionTitle eyebrow="Smart alerts" title="Act on real shop changes" /><div className="mt-6 space-y-3">{notifications.length ? notifications.map((notification) => <article key={notification.id} className="border border-border bg-card p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-primary">{notification.title}</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{notification.detail}</p></div>{!notification.is_read && <Button type="button" size="sm" variant="outline" onClick={() => void markNotificationRead(notification)}>Mark read</Button>}</div></article>) : <Empty text="Alerts will appear when stock reaches a threshold or future business events need your attention." />}</div></section></section>
    <section id="financial" className="mt-10 border-t border-border pt-8"><div className="flex flex-wrap items-end justify-between gap-4"><SectionTitle eyebrow="Financial intelligence" title="Record costs before judging profit" /><Button type="button" onClick={() => setExpenseOpen((open) => !open)}><Plus /> Add expense</Button></div><p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">Estimated net result equals recorded revenue minus the expenses you record here. It is not a replacement for formal accounting or tax advice.</p>{expenseOpen && <form className="mt-6 grid gap-3 border border-border bg-card p-5 md:grid-cols-2" onSubmit={addExpense}><label className="grid gap-2 text-sm font-medium">Category<Select value={expenseForm.category} onValueChange={(category) => setExpenseForm((current) => ({ ...current, category }))}><SelectTrigger aria-label="Expense category"><SelectValue /></SelectTrigger><SelectContent>{expenseCategories.map((category) => <SelectItem key={category} value={category}>{category[0]?.toUpperCase()}{category.slice(1)}</SelectItem>)}</SelectContent></Select></label><label className="grid gap-2 text-sm font-medium">Product (optional)<Select value={expenseForm.productId} onValueChange={(productId) => setExpenseForm((current) => ({ ...current, productId }))}><SelectTrigger aria-label="Expense product"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Shop-wide cost</SelectItem>{products.map((product) => <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>)}</SelectContent></Select></label><Input aria-label="Expense amount" type="number" min="0" step="0.01" placeholder="Amount in ₹" value={expenseForm.amount} onChange={(event) => setExpenseForm((current) => ({ ...current, amount: event.target.value }))} required /><Input aria-label="Expense date" type="date" value={expenseForm.occurredOn} onChange={(event) => setExpenseForm((current) => ({ ...current, occurredOn: event.target.value }))} required /><Textarea aria-label="Expense notes" className="md:col-span-2" placeholder="What was this cost for?" value={expenseForm.notes} onChange={(event) => setExpenseForm((current) => ({ ...current, notes: event.target.value }))} /><Button className="md:w-fit" type="submit" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <WalletCards />} Save expense</Button></form>}<div className="mt-6 overflow-x-auto border-y border-border"><table className="min-w-full text-left text-sm"><thead className="border-b border-border text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"><tr><th className="p-4">Date</th><th className="p-4">Category</th><th className="p-4">Amount</th><th className="p-4">Notes</th><th className="p-4"><span className="sr-only">Actions</span></th></tr></thead><tbody>{expenses.map((expense) => <tr key={expense.id} className="border-b border-border last:border-0"><td className="p-4">{new Date(`${expense.occurred_on}T00:00:00`).toLocaleDateString("en-IN")}</td><td className="p-4 capitalize">{expense.category}</td><td className="p-4 font-medium">₹{expense.amount.toLocaleString("en-IN")}</td><td className="p-4 text-muted-foreground">{expense.notes || "—"}</td><td className="p-4"><Button type="button" variant="ghost" size="icon" aria-label={`Delete expense from ${expense.occurred_on}`} onClick={() => void deleteExpense(expense.id)}><Trash2 /></Button></td></tr>)}</tbody></table></div>{!expenses.length && <Empty text="No expenses have been recorded. Add material, packaging, delivery, marketing or other costs to make financial estimates useful." />}</section>
    <section id="roadmap" className="mt-10 grid gap-8 border-t border-border pt-8 xl:grid-cols-[1.1fr_.9fr]"><div><div className="flex flex-wrap items-end justify-between gap-4"><SectionTitle eyebrow="AI business roadmap" title="Track your next 30, 60 or 90 days" /><Button type="button" onClick={() => setTaskOpen((open) => !open)}><Plus /> Add action</Button></div><p className="mt-3 text-sm leading-6 text-muted-foreground">Create focused actions from the evidence in AI Intelligence, then track them here. AARA does not claim a growth result without recorded outcomes.</p>{taskOpen && <form className="mt-6 grid gap-3 border border-border bg-card p-5 md:grid-cols-2" onSubmit={addTask}><Input aria-label="Growth task title" placeholder="Action to complete" value={taskForm.title} onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))} required /><label className="grid gap-2 text-sm font-medium">Plan period<Select value={taskForm.horizon} onValueChange={(horizon) => setTaskForm((current) => ({ ...current, horizon }))}><SelectTrigger aria-label="Growth plan period"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="30">30-day plan</SelectItem><SelectItem value="60">60-day plan</SelectItem><SelectItem value="90">90-day plan</SelectItem></SelectContent></Select></label><Input aria-label="Growth task target" placeholder="Target (optional)" value={taskForm.target} onChange={(event) => setTaskForm((current) => ({ ...current, target: event.target.value }))} /><Input aria-label="Growth task due date" type="date" value={taskForm.dueDate} onChange={(event) => setTaskForm((current) => ({ ...current, dueDate: event.target.value }))} /><Textarea aria-label="Growth task detail" className="md:col-span-2" placeholder="Why this action matters (optional)" value={taskForm.detail} onChange={(event) => setTaskForm((current) => ({ ...current, detail: event.target.value }))} /><Button className="md:w-fit" type="submit" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <Target />} Save growth action</Button></form>}<div className="mt-6 space-y-3">{tasks.length ? tasks.map((task) => <article key={task.id} className="flex items-start justify-between gap-3 border border-border bg-card p-4"><div><p className={`font-medium ${task.is_completed ? "text-muted-foreground line-through" : "text-primary"}`}>{task.title}</p><p className="mt-1 text-sm text-muted-foreground">{task.horizon_days}-day plan{task.target ? ` · Target: ${task.target}` : ""}{task.due_date ? ` · Due ${new Date(`${task.due_date}T00:00:00`).toLocaleDateString("en-IN")}` : ""}</p>{task.detail && <p className="mt-2 text-sm leading-6 text-muted-foreground">{task.detail}</p>}</div><div className="flex shrink-0 gap-1"><Button type="button" size="sm" variant={task.is_completed ? "outline" : "default"} onClick={() => void toggleTask(task)}>{task.is_completed ? "Reopen" : <><CheckCircle2 /> Complete</>}</Button><Button type="button" size="icon" variant="ghost" aria-label={`Delete growth task ${task.title}`} onClick={() => void deleteTask(task.id)}><Trash2 /></Button></div></article>) : <Empty text="No growth actions yet. Add a practical next step from your shop’s actual evidence." />}</div></div><aside className="border border-gold bg-card p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Business health score</p><h2 className="mt-2 text-3xl text-primary">Readiness from your recorded signals</h2>{health === null ? <Empty text="Insufficient recorded activity to calculate a health score. Add products, receive customer activity or record operational data first." /> : <><p className="mt-6 text-6xl text-primary">{health}<span className="text-xl text-muted-foreground">/100</span></p><p className="mt-3 text-sm leading-6 text-muted-foreground">This readiness indicator combines listed products, recent orders, product attention and stock thresholds. It does not rate customer satisfaction, competitor position or future demand without data.</p><div className="mt-6 space-y-3 text-sm"><HealthRow label="Product readiness" value={Math.min(100, products.length * 20)} /><HealthRow label="Customer activity" value={Math.min(100, intelligence.totals.orderCount * 20)} /><HealthRow label="Product attention" value={Math.min(100, intelligence.totals.productViews * 10)} /><HealthRow label="Inventory coverage" value={Math.max(0, 100 - lowStock.length * 30)} /></div></>}</aside></section>
  </div></main>;
}

function Metric({ icon: Icon, label, value, note }: { icon: typeof Landmark; label: string; value: string; note: string }) { return <article className="border border-border bg-card p-5"><Icon className="size-5 text-gold" /><p className="mt-5 text-2xl font-semibold text-primary">{value}</p><p className="mt-1 text-sm font-medium text-foreground">{label}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{note}</p></article>; }
function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) { return <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{eyebrow}</p><h2 className="mt-2 text-4xl text-primary">{title}</h2></div>; }
function Empty({ text }: { text: string }) { return <p className="mt-6 border-y border-border py-6 text-sm leading-6 text-muted-foreground">{text}</p>; }
function HealthRow({ label, value }: { label: string; value: number }) { return <div><div className="flex justify-between gap-3"><span>{label}</span><strong>{value}%</strong></div><div className="mt-2 h-2 bg-muted"><div className="h-full bg-gold" style={{ width: `${value}%` }} /></div></div>; }