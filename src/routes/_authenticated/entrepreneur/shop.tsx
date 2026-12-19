import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BarChart3, Copy, LoaderCircle, LogOut, Package, Pencil, Plus, Sparkles, Store, Truck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QrCodeCard } from "@/components/qr-code-card";
import { supabase } from "@/integrations/supabase/client";
import { employeeSchema, type EmployeeForm } from "@/lib/shop-schema";

export const Route = createFileRoute("/_authenticated/entrepreneur/shop")({
  head: () => ({ meta: [{ title: "Entrepreneur dashboard | AARA INSIGHTS" }, { name: "description", content: "Manage your AARA INSIGHTS shop, products, orders, and visitors." }, { property: "og:title", content: "Entrepreneur dashboard | AARA INSIGHTS" }, { property: "og:description", content: "Manage your AARA INSIGHTS shop, products, orders, and visitors." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EntrepreneurShop,
});

type Shop = { id: string; name: string; category: string; location: string | null; shop_code: string | null; shop_slug: string | null; description: string | null; contact_email: string | null; shop_phone: string | null; instagram_url: string | null; logo_path: string | null };
type Employee = { id: string; employee_name: string; designation: string; referral_code: string; employee_phone: string | null; employee_email: string | null };
type Product = { id: string; name: string; inventory_quantity: number; created_at: string };
type Order = { id: string; customer_name: string | null; entrepreneur_status: string; subtotal: number; created_at: string };
type OrderItem = { order_id: string; product_name: string; quantity: number; unit_price: number };
type Activity = { id: string; text: string; date: string };

const emptyEmployee: EmployeeForm = { name: "", phone: "", email: "", designation: "Sales Staff" };
const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;

function EntrepreneurShop() {
  const navigate = useNavigate();
  const [shop, setShop] = useState<Shop | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [shopVisits, setShopVisits] = useState(0);
  const [productViews, setProductViews] = useState(0);
  const [adding, setAdding] = useState(false);
  const [newEmployee, setNewEmployee] = useState(emptyEmployee);
  const [saving, setSaving] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileLogo, setProfileLogo] = useState<File | null>(null);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { await navigate({ to: "/auth" }); return; }

    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id, name, category, location, shop_code, shop_slug, description, contact_email, shop_phone, instagram_url, logo_path")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (businessError) { toast.error("Your shop could not be loaded."); return; }
    if (!business) { await navigate({ to: "/entrepreneur/register" }); return; }

    const [employeeResult, productResult, orderResult, itemResult, visitResult, viewResult] = await Promise.all([
      supabase.from("shop_employees").select("id, employee_name, designation, referral_code, employee_phone, employee_email").eq("shop_id", business.id).order("created_at"),
      supabase.from("products").select("id, name, inventory_quantity, created_at").eq("business_id", business.id).order("created_at", { ascending: false }),
      supabase.from("customer_orders").select("id, customer_name, entrepreneur_status, subtotal, created_at").order("created_at", { ascending: false }).limit(20),
      supabase.from("customer_order_items").select("order_id, product_name, quantity, unit_price").order("created_at", { ascending: false }),
      supabase.from("shop_visits").select("id", { count: "exact", head: true }).eq("business_id", business.id),
      supabase.from("product_views").select("id", { count: "exact", head: true }).eq("business_id", business.id),
    ]);
    for (const result of [employeeResult, productResult, orderResult, itemResult, visitResult, viewResult]) if (result.error) toast.error("Some dashboard information is unavailable right now.");
    setShop(business);
    setEmployees(employeeResult.data ?? []);
    setProducts(productResult.data ?? []);
    setOrders(orderResult.data ?? []);
    setOrderItems(itemResult.data ?? []);
    setShopVisits(visitResult.count ?? 0);
    setProductViews(viewResult.count ?? 0);
  }

  useEffect(() => { void load(); }, []);

  async function addEmployee() {
    const result = employeeSchema.safeParse(newEmployee);
    if (!result.success || !shop) { toast.error(result.error?.issues[0]?.message ?? "Complete the employee details."); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }
    const { error } = await supabase.from("shop_employees").insert({ shop_id: shop.id, owner_id: user.id, employee_name: newEmployee.name, employee_phone: newEmployee.phone || null, employee_email: newEmployee.email || null, designation: newEmployee.designation });
    if (error) toast.error(error.message);
    else { setNewEmployee(emptyEmployee); setAdding(false); toast.success("Employee added with a unique referral code."); await load(); }
    setSaving(false);
  }

  async function saveProfile() {
    if (!shop) return;
    setSaving(true);
    try {
      let logoPath = shop.logo_path;
      if (profileLogo) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !profileLogo.type.match(/^image\/(jpeg|png|webp)$/) || profileLogo.size > 5 * 1024 * 1024) throw new Error("Use a JPG, PNG or WEBP logo under 5 MB.");
        const extension = profileLogo.name.split(".").pop()?.toLowerCase() || "png";
        const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("shop-logos").upload(path, profileLogo, { contentType: profileLogo.type });
        if (uploadError) throw uploadError;
        logoPath = path;
      }
      const { error } = await supabase.from("businesses").update({ description: shop.description, contact_email: shop.contact_email, shop_phone: shop.shop_phone, location: shop.location, instagram_url: shop.instagram_url, logo_path: logoPath }).eq("id", shop.id);
      if (error) throw error;
      setEditingProfile(false); setProfileLogo(null); toast.success("Shop profile updated."); await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Your profile could not be updated."); } finally { setSaving(false); }
  }

  async function updateOrderStatus(orderId: string, status: string) {
    setSaving(true);
    const { error } = await supabase.rpc("update_entrepreneur_order_status", { p_order_id: orderId, p_status: status });
    if (error) toast.error("The order status could not be updated.");
    else { toast.success("Order status updated."); await load(); }
    setSaving(false);
  }

  async function signOut() { await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); }

  if (!shop?.shop_slug) return <main className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="animate-spin text-primary" /></main>;

  const inventory = products.reduce((total, product) => total + product.inventory_quantity, 0);
  const pendingOrders = orders.filter((order) => order.entrepreneur_status === "pending").length;
  const activities: Activity[] = [
    ...products.map((product) => ({ id: `product-${product.id}`, text: `${product.name} was added to your products`, date: product.created_at })),
    ...orders.map((order) => ({ id: `order-${order.id}`, text: `New order from ${order.customer_name || "a customer"}`, date: order.created_at })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 6);
  const shopUrl = `${window.location.origin}/shop/${encodeURIComponent(shop.shop_slug)}`;

  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><Link to="/" className="truncate text-xl font-bold tracking-[0.12em] text-primary sm:text-2xl">AARA INSIGHTS</Link><div className="flex flex-wrap items-center justify-end gap-1"><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/shop">Overview</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/intelligence"><Sparkles /> AI Intelligence</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/marketing">Marketing</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/operations"><BarChart3 /> Operations</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/products" search={{ upload: true, tab: "upload", q: "", category: "all" }}><Plus /> Upload product</Link></Button><Button asChild variant="ghost" size="sm"><Link to="/entrepreneur/products" search={{ tab: "products", q: "", category: "all" }}><Package /> My products</Link></Button><a href="#orders" className="inline-flex h-8 items-center rounded-md px-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground">Orders</a><a href="#analytics" className="inline-flex h-8 items-center rounded-md px-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground">Analytics</a><a href="#shop-profile" className="inline-flex h-8 items-center rounded-md px-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground">Shop profile</a><Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={() => void signOut()}><LogOut /></Button></div></div></header><div className="page-shell py-10 sm:py-14"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Entrepreneur dashboard</p><div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-5xl text-primary">{shop.name}</h1><p className="mt-2 text-muted-foreground">{shop.category} · {shop.location ?? "Location pending"}</p></div><div className="flex flex-wrap gap-2"><Button asChild><Link to="/entrepreneur/intelligence"><Sparkles /> AI Intelligence</Link></Button><Button asChild variant="outline"><Link to="/entrepreneur/marketing">Marketing</Link></Button><Button asChild variant="outline"><Link to="/entrepreneur/operations"><BarChart3 /> Operations</Link></Button><Button asChild><Link to="/entrepreneur/products" search={{ upload: true }}><Plus /> Upload product</Link></Button><Button asChild variant="outline"><Link to="/shop/$slug" params={{ slug: shop.shop_slug }}>View public shop</Link></Button></div></div>
    <section className="mt-9"><div className="flex items-center gap-2"><BarChart3 className="size-5 text-gold" /><h2 className="text-3xl text-primary">Dashboard overview</h2></div><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Total products" value={String(products.length)} icon={Package} /><Metric label="Total orders" value={String(orders.length)} icon={Truck} /><Metric label="Shop visitors" value={String(shopVisits)} icon={Users} /><Metric label="Pending orders" value={String(pendingOrders)} icon={Store} /></div></section>
    <section id="orders" className="mt-10 grid gap-8 scroll-mt-24 lg:grid-cols-[1.15fr_.85fr]"><div className="border-t border-border pt-8"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Orders management</p><h2 className="mt-2 text-4xl text-primary">Recent customer orders</h2></div><span className="text-sm text-muted-foreground">{orders.length} total</span></div>{orders.length ? <div className="mt-6 divide-y divide-border border-y border-border">{orders.map((order) => { const lines = orderItems.filter((item) => item.order_id === order.id); return <article key={order.id} className="grid gap-4 py-5 sm:grid-cols-[minmax(0,1fr)_11rem]"><div><h3 className="text-xl text-primary">{order.customer_name || "Customer"}</h3><p className="mt-1 text-sm text-muted-foreground">{lines.length ? lines.map((line) => `${line.product_name} × ${line.quantity}`).join(" · ") : "Order details are being prepared."}</p><p className="mt-2 text-sm font-medium text-primary">₹{order.subtotal.toLocaleString("en-IN")} · {new Date(order.created_at).toLocaleDateString("en-IN")}</p></div><Select value={order.entrepreneur_status} onValueChange={(status) => void updateOrderStatus(order.id, status)} disabled={saving}><SelectTrigger aria-label={`Status for order from ${order.customer_name || "customer"}`}><SelectValue /></SelectTrigger><SelectContent>{orderStatuses.map((status) => <SelectItem key={status} value={status}>{status[0]?.toUpperCase()}{status.slice(1)}</SelectItem>)}</SelectContent></Select></article>; })}</div> : <Empty text="Orders from customers will appear here when they are placed." />}</div>
      <aside id="analytics" className="scroll-mt-24 border-t border-border pt-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Visitor analytics</p><h2 className="mt-2 text-4xl text-primary">Shop activity</h2><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-1"><Metric label="Unique shop visits" value={String(shopVisits)} icon={Users} /><Metric label="Product detail views" value={String(productViews)} icon={BarChart3} /><Metric label="Units tracked" value={String(inventory)} icon={Package} /></div><p className="mt-5 text-sm leading-6 text-muted-foreground">Visits are recorded from public shop and product pages. Dashboard refreshes do not increase these figures.</p></aside></section>
    <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_.9fr]"><div className="border-t border-border pt-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Recent activities</p><h2 className="mt-2 text-4xl text-primary">Your latest shop activity</h2>{activities.length ? <div className="mt-6 divide-y divide-border border-y border-border">{activities.map((activity) => <article key={activity.id} className="py-4"><p className="font-medium text-primary">{activity.text}</p><p className="mt-1 text-sm text-muted-foreground">{new Date(activity.date).toLocaleDateString("en-IN")}</p></article>)}</div> : <Empty text="Your product and order activity will appear here." />}</div><div className="border-t border-border pt-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Public shop QR</p><h2 className="mt-2 text-4xl text-primary">Share your storefront</h2><div className="mt-6"><QrCodeCard shopName={shop.name} shopUrl={shopUrl} /></div></div></section>
    <section id="shop-profile" className="mt-10 scroll-mt-24 border-t border-border pt-8"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Shop profile</p><h2 className="mt-2 text-4xl text-primary">Your public details</h2></div><Button type="button" variant="outline" onClick={() => setEditingProfile((value) => !value)}><Pencil /> Edit profile</Button></div>{editingProfile ? <section className="mt-6 grid gap-4 border border-border bg-card p-5 md:grid-cols-2"><Input value={shop.location ?? ""} placeholder="Shop location" onChange={(event) => setShop({ ...shop, location: event.target.value })} /><Input type="email" value={shop.contact_email ?? ""} placeholder="Public shop email" onChange={(event) => setShop({ ...shop, contact_email: event.target.value })} /><Input value={shop.shop_phone ?? ""} placeholder="Public shop phone" onChange={(event) => setShop({ ...shop, shop_phone: event.target.value })} /><Input value={shop.instagram_url ?? ""} placeholder="Instagram URL or username" onChange={(event) => setShop({ ...shop, instagram_url: event.target.value })} /><Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setProfileLogo(event.target.files?.[0] ?? null)} /><textarea className="min-h-28 border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring md:col-span-2" value={shop.description ?? ""} placeholder="Shop description" onChange={(event) => setShop({ ...shop, description: event.target.value })} /><Button className="md:w-fit" disabled={saving} onClick={() => void saveProfile()}>{saving ? <LoaderCircle className="animate-spin" /> : <Pencil />} Save profile</Button></section> : <p className="mt-5 max-w-2xl text-sm leading-6 text-muted-foreground">{shop.description || "Add your shop description, location, and public contact details."}</p>}</section>
    <section className="mt-10 border-t border-border pt-8"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Employee management</p><h2 className="mt-2 text-4xl text-primary">Your team</h2></div><Button type="button" onClick={() => setAdding((value) => !value)}><Plus /> Add employee</Button></div>{adding ? <section className="mt-6 grid gap-4 border border-border bg-card p-5 md:grid-cols-2"><Input placeholder="Employee full name" value={newEmployee.name} onChange={(event) => setNewEmployee({ ...newEmployee, name: event.target.value })} /><Input placeholder="Job role" value={newEmployee.designation} onChange={(event) => setNewEmployee({ ...newEmployee, designation: event.target.value })} /><Input placeholder="Phone number (optional)" value={newEmployee.phone} onChange={(event) => setNewEmployee({ ...newEmployee, phone: event.target.value })} /><Input placeholder="Email (optional)" type="email" value={newEmployee.email} onChange={(event) => setNewEmployee({ ...newEmployee, email: event.target.value })} /><Button className="md:col-span-2 md:w-fit" disabled={saving} onClick={() => void addEmployee()}>{saving ? <LoaderCircle className="animate-spin" /> : <Plus />} Save employee</Button></section> : null}<div className="mt-6 divide-y divide-border border-y border-border">{employees.length ? employees.map((employee) => <article key={employee.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div><h3 className="text-xl text-primary">{employee.employee_name}</h3><p className="mt-1 text-sm text-muted-foreground">{employee.designation}</p></div><div className="flex items-center gap-2"><code className="border border-border bg-card px-3 py-2 text-sm text-primary">{employee.referral_code}</code><Button type="button" size="icon" variant="outline" aria-label={`Copy ${employee.employee_name}'s referral code`} title="Copy referral code" onClick={() => void navigator.clipboard.writeText(employee.referral_code).then(() => toast.success("Referral code copied."))}><Copy /></Button></div></article>) : <p className="py-7 text-sm text-muted-foreground">No employees have been added yet.</p>}</div></section></div></main>;
}

function Metric({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Store }) { return <section className="border border-border bg-card p-5"><Icon className="size-5 text-gold" /><p className="mt-5 text-2xl font-semibold text-primary">{value}</p><p className="mt-1 text-sm text-muted-foreground">{label}</p></section>; }
function Empty({ text }: { text: string }) { return <p className="mt-6 border-y border-border py-7 text-sm text-muted-foreground">{text}</p>; }