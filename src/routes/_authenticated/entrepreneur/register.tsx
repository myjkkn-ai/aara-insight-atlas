import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronLeft, ChevronRight, LoaderCircle, Minus, Plus, Store } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { caretAfterFormatting, formatIndianPhoneInput, formatUppercaseForTyping, normalizeUppercaseText } from "@/lib/form-input";
import { employeeRoles, employeeSchema, ownerSchema, shopCategories, shopSchema, type EmployeeForm, type OwnerForm, type ShopForm } from "@/lib/shop-schema";

export const Route = createFileRoute("/_authenticated/entrepreneur/register")({
  head: () => ({ meta: [{ title: "Register your shop | AARA INSIGHTS" }, { name: "description", content: "Create your digital shop identity with AARA INSIGHTS." }, { property: "og:title", content: "Register your shop | AARA INSIGHTS" }, { property: "og:description", content: "Create your digital shop identity with AARA INSIGHTS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: EntrepreneurRegister,
});

const blankEmployee = (): EmployeeForm => ({ name: "", phone: "", email: "", designation: "Sales Staff" });
const initialShop: ShopForm = { name: "", category: "Fashion and Clothing", customCategory: "", description: "", location: "", address: "", pincode: "", district: "", state: "", email: "", phone: "+91", alternativePhone: "", instagram: "", social: "" };
const initialOwner: OwnerForm = { fullName: "", email: "", phone: "+91", designation: "Shop Owner" };

function EntrepreneurRegister() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [shop, setShop] = useState(initialShop);
  const [owner, setOwner] = useState(initialOwner);
  const [employees, setEmployees] = useState<EmployeeForm[]>([]);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [logo, setLogo] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const stages = ["Shop", "Owner", "Employees", "Review"];
  const categoryLabel = shop.category === "Other" ? shop.customCategory : shop.category;
  const canShowLogo = useMemo(() => logo ? `${logo.name} selected` : "Add a PNG, JPG or WEBP up to 5 MB.", [logo]);

  function updateShop(key: keyof ShopForm, value: string) { setShop((current) => ({ ...current, [key]: value })); }
  function updateOwner(key: keyof OwnerForm, value: string) { setOwner((current) => ({ ...current, [key]: value })); }
  function setCount(value: number) { const count = Math.max(0, Math.min(50, Number.isFinite(value) ? Math.floor(value) : 0)); setEmployeeCount(count); setEmployees((current) => Array.from({ length: count }, (_, index) => current[index] ?? blankEmployee())); }
  function updateEmployee(index: number, key: keyof EmployeeForm, value: string) { setEmployees((current) => current.map((employee, itemIndex) => itemIndex === index ? { ...employee, [key]: value } : employee)); }

  function uppercaseChange(update: (value: string) => void, event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const input = event.currentTarget;
    const rawValue = input.value;
    const caret = input.selectionStart ?? input.value.length;
    const value = formatUppercaseForTyping(rawValue);
    if (value !== rawValue) {
      input.value = value;
      const nextCaret = caretAfterFormatting(rawValue, caret);
      input.setSelectionRange(nextCaret, nextCaret);
    }
    update(value);
  }

  function uppercaseBlur(update: (value: string) => void, event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) { update(normalizeUppercaseText(event.currentTarget.value)); }

  function focusNextField(current: HTMLElement) {
    const fields = Array.from(document.querySelectorAll<HTMLElement>("[data-registration-field]"));
    const index = fields.indexOf(current);
    const next = fields.slice(index + 1).find((field) => !field.hasAttribute("disabled") && !field.hasAttribute("readonly") && field.getAttribute("aria-hidden") !== "true" && (!(field instanceof HTMLInputElement) || field.type !== "hidden"));
    next?.focus();
  }

  function advanceFromField(field: string) {
    queueMicrotask(() => {
      const current = document.querySelector<HTMLElement>(`[data-registration-field='${field}']`);
      if (current) focusNextField(current);
    });
  }

  function fieldError(field: string) {
    if (field.startsWith("shop-")) {
      const key = field.slice(5) as keyof ShopForm;
      return shopSchema.safeParse(shop).error?.issues.find((issue) => issue.path[0] === key)?.message;
    }
    if (field.startsWith("owner-")) {
      const key = field.slice(6) as keyof OwnerForm;
      return ownerSchema.safeParse(owner).error?.issues.find((issue) => issue.path[0] === key)?.message;
    }
    const match = /^employee-(\d+)-(.+)$/.exec(field);
    if (match) {
      const index = Number(match[1]);
      const key = match[2] as keyof EmployeeForm;
      const employee = employees[index];
      return employee ? employeeSchema.safeParse(employee).error?.issues.find((issue) => issue.path[0] === key)?.message : undefined;
    }
    return undefined;
  }

  function handleFormKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (!(target instanceof HTMLElement) || target instanceof HTMLTextAreaElement || !target.matches("[data-registration-field]")) return;
    if (target.getAttribute("data-state") === "open") return;
    if (target.getAttribute("role") === "combobox") return;
    const message = fieldError(target.dataset["registrationField"] ?? "");
    if (message) { event.preventDefault(); toast.error(message); target.focus(); return; }
    event.preventDefault();
    focusNextField(target);
  }

  function validateStep() {
    if (step === 1) {
      const result = shopSchema.safeParse(shop);
      if (!result.success || (shop.category === "Other" && !shop.customCategory.trim()) || !logo) { toast.error(!logo ? "Add your shop logo to continue." : result.error?.issues[0]?.message ?? "Enter your custom category."); return false; }
    }
    if (step === 2) { const result = ownerSchema.safeParse(owner); if (!result.success) { toast.error(result.error.issues[0]?.message ?? "Check the owner details."); return false; } }
    if (step === 3 && employees.some((employee) => !employeeSchema.safeParse(employee).success)) { toast.error("Complete each employee record before continuing."); return false; }
    return true;
  }
  function next() { if (validateStep()) setStep((current) => Math.min(4, current + 1)); }

  async function submit() {
    if (!confirmed) { toast.error("Please confirm the registration details."); return; }
    if (!validateStep() || !logo) return;
    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { await navigate({ to: "/auth" }); return; }
      const { data: existing } = await supabase.from("businesses").select("id").eq("owner_id", user.id).maybeSingle();
      if (existing) { toast.error("You already have a registered shop. Manage it from your workspace."); await navigate({ to: "/entrepreneur/shop" }); return; }
      if (!logo.type.match(/^image\/(jpeg|png|webp)$/) || logo.size > 5 * 1024 * 1024) throw new Error("Use a JPG, PNG or WEBP logo under 5 MB.");
      const extension = logo.name.split(".").pop()?.toLowerCase() || "png";
      const logoPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const upload = await supabase.storage.from("shop-logos").upload(logoPath, logo, { contentType: logo.type, upsert: false });
      if (upload.error) throw upload.error;
      const { data: business, error } = await supabase.from("businesses").insert({ owner_id: user.id, name: shop.name, category: shop.category, custom_category: shop.customCategory || null, description: shop.description, logo_path: logoPath, location: shop.location, contact_email: shop.email, shop_phone: shop.phone, alternative_phone: shop.alternativePhone || null, instagram_url: shop.instagram || null, social_media_url: shop.social || null, address: shop.address, district: shop.district, state: shop.state, pincode: shop.pincode, owner_full_name: owner.fullName, owner_email: owner.email, owner_phone: owner.phone, owner_designation: owner.designation, employee_count: employees.length, stage: "registered" }).select("id, shop_code, shop_slug, name, category").single();
      if (error || !business) throw error ?? new Error("Your shop could not be saved.");
      if (employees.length) { const { error: employeeError } = await supabase.from("shop_employees").insert(employees.map((employee) => ({ shop_id: business.id, owner_id: user.id, employee_name: employee.name, employee_phone: employee.phone || null, employee_email: employee.email || null, designation: employee.designation }))); if (employeeError) throw employeeError; }
      toast.success("Your shop is ready. Welcome to your entrepreneur dashboard.");
      await navigate({ to: "/entrepreneur/shop" });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Your shop could not be registered."); } finally { setSubmitting(false); }
  }

  return <main className="min-h-screen bg-background"><header className="border-b border-border bg-card"><div className="page-shell flex h-20 items-center justify-between"><Link to="/" className="text-2xl font-bold tracking-[0.12em] text-primary">AARA INSIGHTS</Link><span className="hidden text-sm text-muted-foreground sm:block">Entrepreneur registration</span></div></header><div className="page-shell py-10 sm:py-14"><Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="size-4" /> Back to home</Link><div className="mt-8 max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Your digital business identity</p><h1 className="mt-3 text-5xl text-primary sm:text-6xl">Welcome to AARA INSIGHTS</h1><p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">Let&apos;s get your business connected. Register your shop and create your digital business identity with AARA INSIGHTS.</p></div><ol className="mt-10 grid grid-cols-4 gap-2 border-y border-border py-4">{stages.map((stage, index) => <li key={stage} className="min-w-0"><span className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${step > index + 1 ? "bg-primary text-primary-foreground" : step === index + 1 ? "bg-gold text-primary" : "bg-muted text-muted-foreground"}`}>{step > index + 1 ? <Check className="size-4" /> : index + 1}</span><span className="mt-2 block truncate text-xs font-medium text-muted-foreground">{stage}</span></li>)}</ol>
    <div className="mt-9 max-w-4xl border border-border bg-card p-5 sm:p-8" onKeyDown={handleFormKeyDown}>{step === 1 && <ShopFields shop={shop} update={updateShop} logoText={canShowLogo} onLogo={(file) => { setLogo(file); if (file) queueMicrotask(() => { const logoInput = document.querySelector<HTMLElement>("[data-registration-field='shop-logo']"); if (logoInput) focusNextField(logoInput); }); }} uppercaseChange={uppercaseChange} uppercaseBlur={uppercaseBlur} advanceFromField={advanceFromField} />}{step === 2 && <OwnerFields owner={owner} update={updateOwner} uppercaseChange={uppercaseChange} uppercaseBlur={uppercaseBlur} advanceFromField={advanceFromField} />}{step === 3 && <EmployeeFields count={employeeCount} employees={employees} setCount={setCount} update={updateEmployee} uppercaseChange={uppercaseChange} uppercaseBlur={uppercaseBlur} advanceFromField={advanceFromField} />}{step === 4 && <Review shop={shop} owner={owner} employees={employees} logo={logo} confirmed={confirmed} setConfirmed={setConfirmed} edit={setStep} />}
      <div className="mt-10 flex items-center justify-between gap-3 border-t border-border pt-5">{step > 1 ? <Button type="button" variant="outline" onClick={() => setStep((current) => current - 1)}><ChevronLeft /> Back</Button> : <span />}{step < 4 ? <Button type="button" onClick={next}>Continue <ChevronRight /></Button> : <Button type="button" disabled={submitting} onClick={() => void submit()}>{submitting ? <LoaderCircle className="animate-spin" /> : <Store />} Complete Shop Registration</Button>}</div>
    </div></div></main>;
}

function Field({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) { return <label className="grid gap-2 text-sm font-medium">{label}{children}{note ? <span className="text-xs font-normal text-muted-foreground">{note}</span> : null}</label>; }
type TextChange = (update: (value: string) => void, event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
type TextBlur = (update: (value: string) => void, event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
function ShopFields({ shop, update, logoText, onLogo, uppercaseChange, uppercaseBlur, advanceFromField }: { shop: ShopForm; update: (key: keyof ShopForm, value: string) => void; logoText: string; onLogo: (file: File | null) => void; uppercaseChange: TextChange; uppercaseBlur: TextBlur; advanceFromField: (field: string) => void }) { return <><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">01 — Shop Information</p><h2 className="mt-2 text-4xl text-primary">Introduce your shop.</h2><div className="mt-8 grid gap-5 md:grid-cols-2"><Field label="Shop name"><Input data-registration-field="shop-name" value={shop.name} onChange={(event) => uppercaseChange((value) => update("name", value), event)} onBlur={(event) => uppercaseBlur((value) => update("name", value), event)} /></Field><Field label="Primary category"><Select value={shop.category} onValueChange={(value) => { update("category", value); advanceFromField("shop-category"); }}><SelectTrigger data-registration-field="shop-category"><SelectValue /></SelectTrigger><SelectContent>{shopCategories.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></Field>{shop.category === "Other" ? <Field label="Your category"><Input data-registration-field="shop-customCategory" value={shop.customCategory} onChange={(event) => uppercaseChange((value) => update("customCategory", value), event)} onBlur={(event) => uppercaseBlur((value) => update("customCategory", value), event)} /></Field> : null}<Field label="Shop logo" note={logoText}><Input data-registration-field="shop-logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onLogo(event.target.files?.[0] ?? null)} /></Field><Field label="Official shop email"><Input data-registration-field="shop-email" type="email" value={shop.email} onChange={(event) => update("email", event.target.value.trimStart().toLowerCase())} /></Field><Field label="Shop phone number"><Input data-registration-field="shop-phone" inputMode="tel" value={shop.phone} onChange={(event) => update("phone", formatIndianPhoneInput(event.target.value))} /></Field><Field label="Alternative contact number"><Input data-registration-field="shop-alternativePhone" inputMode="tel" value={shop.alternativePhone} onChange={(event) => update("alternativePhone", formatIndianPhoneInput(event.target.value))} /></Field><Field label="Instagram URL or username"><Input data-registration-field="shop-instagram" value={shop.instagram} onChange={(event) => update("instagram", event.target.value.trimStart())} placeholder="@yourshop or https://…" /></Field><Field label="Other social media URL"><Input data-registration-field="shop-social" value={shop.social} onChange={(event) => update("social", event.target.value.trimStart())} placeholder="https://…" /></Field><Field label="Shop location"><Input data-registration-field="shop-location" value={shop.location} onChange={(event) => uppercaseChange((value) => update("location", value), event)} onBlur={(event) => uppercaseBlur((value) => update("location", value), event)} /></Field><Field label="District"><Input data-registration-field="shop-district" value={shop.district} onChange={(event) => uppercaseChange((value) => update("district", value), event)} onBlur={(event) => uppercaseBlur((value) => update("district", value), event)} /></Field><Field label="State"><Input data-registration-field="shop-state" value={shop.state} onChange={(event) => uppercaseChange((value) => update("state", value), event)} onBlur={(event) => uppercaseBlur((value) => update("state", value), event)} /></Field><Field label="Pincode"><Input data-registration-field="shop-pincode" inputMode="numeric" value={shop.pincode} onChange={(event) => update("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))} /></Field><Field label="Full shop address"><Input data-registration-field="shop-address" value={shop.address} onChange={(event) => uppercaseChange((value) => update("address", value), event)} onBlur={(event) => uppercaseBlur((value) => update("address", value), event)} /></Field></div><Field label="Shop description"><textarea data-registration-field="shop-description" value={shop.description} onChange={(event) => uppercaseChange((value) => update("description", value), event)} onBlur={(event) => uppercaseBlur((value) => update("description", value), event)} className="min-h-32 w-full resize-y border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring" /></Field></> }
function OwnerFields({ owner, update, uppercaseChange, uppercaseBlur, advanceFromField }: { owner: OwnerForm; update: (key: keyof OwnerForm, value: string) => void; uppercaseChange: TextChange; uppercaseBlur: TextBlur; advanceFromField: (field: string) => void }) { const roles = ["Shop Owner", "Founder", "Managing Partner", "Proprietor", "Manager", "Other"]; return <><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">02 — Owner Information</p><h2 className="mt-2 text-4xl text-primary">Who represents this shop?</h2><p className="mt-3 text-sm text-muted-foreground">Owner contact details remain private and are separate from the shop&apos;s public contact information.</p><div className="mt-8 grid gap-5 md:grid-cols-2"><Field label="Owner’s full name"><Input data-registration-field="owner-fullName" value={owner.fullName} onChange={(event) => uppercaseChange((value) => update("fullName", value), event)} onBlur={(event) => uppercaseBlur((value) => update("fullName", value), event)} /></Field><Field label="Designation"><Select value={owner.designation} onValueChange={(value) => { update("designation", value); advanceFromField("owner-designation"); }}><SelectTrigger data-registration-field="owner-designation"><SelectValue /></SelectTrigger><SelectContent>{roles.map((role) => <SelectItem value={role} key={role}>{role}</SelectItem>)}</SelectContent></Select></Field><Field label="Owner’s email address"><Input data-registration-field="owner-email" type="email" value={owner.email} onChange={(event) => update("email", event.target.value.trimStart().toLowerCase())} /></Field><Field label="Owner’s phone number"><Input data-registration-field="owner-phone" inputMode="tel" value={owner.phone} onChange={(event) => update("phone", formatIndianPhoneInput(event.target.value))} /></Field></div></> }
function EmployeeFields({ count, employees, setCount, update, uppercaseChange, uppercaseBlur, advanceFromField }: { count: number; employees: EmployeeForm[]; setCount: (count: number) => void; update: (index: number, key: keyof EmployeeForm, value: string) => void; uppercaseChange: TextChange; uppercaseBlur: TextBlur; advanceFromField: (field: string) => void }) { return <><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">03 — Labour and Employee Information</p><h2 className="mt-2 text-4xl text-primary">Your people make the shop.</h2><Field label="How many employees or workers are working in your shop?" note="You can enter zero if you work independently."><div className="flex max-w-48 items-center gap-2"><Button type="button" variant="outline" size="icon" aria-label="Remove employee" onClick={() => setCount(count - 1)}><Minus /></Button><Input className="text-center" type="number" min="0" max="50" value={count} onChange={(event) => setCount(Number(event.target.value))} /><Button type="button" variant="outline" size="icon" aria-label="Add employee" onClick={() => setCount(count + 1)}><Plus /></Button></div></Field><div className="mt-8 space-y-6">{employees.map((employee, index) => <section key={index} className="border-t border-border pt-6"><p className="text-sm font-semibold text-primary">Employee {index + 1}</p><div className="mt-4 grid gap-5 md:grid-cols-2"><Field label="Full name"><Input data-registration-field={`employee-${index}-name`} value={employee.name} onChange={(event) => uppercaseChange((value) => update(index, "name", value), event)} onBlur={(event) => uppercaseBlur((value) => update(index, "name", value), event)} /></Field><Field label="Designation / job role"><Select value={employee.designation} onValueChange={(value) => { update(index, "designation", value); advanceFromField(`employee-${index}-designation`); }}><SelectTrigger data-registration-field={`employee-${index}-designation`}><SelectValue /></SelectTrigger><SelectContent>{employeeRoles.map((role) => <SelectItem key={role} value={role}>{role}</SelectItem>)}</SelectContent></Select></Field><Field label="Phone number"><Input data-registration-field={`employee-${index}-phone`} inputMode="tel" value={employee.phone} onChange={(event) => update(index, "phone", formatIndianPhoneInput(event.target.value))} /></Field><Field label="Email address"><Input data-registration-field={`employee-${index}-email`} type="email" value={employee.email} onChange={(event) => update(index, "email", event.target.value.trimStart().toLowerCase())} /></Field></div></section>)}</div></> }
function Review({ shop, owner, employees, logo, confirmed, setConfirmed, edit }: { shop: ShopForm; owner: OwnerForm; employees: EmployeeForm[]; logo: File | null; confirmed: boolean; setConfirmed: (value: boolean) => void; edit: (step: number) => void }) { return <><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">04 — Review Your Details</p><h2 className="mt-2 text-4xl text-primary">Ready to connect?</h2><div className="mt-8 grid gap-4 md:grid-cols-2"><ReviewBlock title="Shop details" edit={() => edit(1)} lines={[shop.name, shop.category === "Other" ? shop.customCategory : shop.category, shop.description, logo?.name ?? "No logo selected"]} /><ReviewBlock title="Contact & location" edit={() => edit(1)} lines={[shop.email, shop.phone, shop.address, `${shop.district}, ${shop.state} — ${shop.pincode}`]} /><ReviewBlock title="Owner details" edit={() => edit(2)} lines={[owner.fullName, owner.designation, owner.email, owner.phone]} /><ReviewBlock title="Employee information" edit={() => edit(3)} lines={[`${employees.length} registered employee${employees.length === 1 ? "" : "s"}`, ...employees.map((employee) => `${employee.name} — ${employee.designation}`)]} /></div><div className="mt-7 flex items-start gap-3"><Checkbox id="confirm" checked={confirmed} onCheckedChange={(value) => setConfirmed(value === true)} /><Label htmlFor="confirm" className="leading-6">I confirm that the information provided is accurate and that I am authorised to register this business on AARA INSIGHTS.</Label></div></> }
function ReviewBlock({ title, lines, edit }: { title: string; lines: string[]; edit: () => void }) { return <section className="border border-border bg-background p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-display text-2xl text-primary">{title}</h3><Button type="button" variant="ghost" size="sm" onClick={edit}>Edit</Button></div><div className="mt-3 space-y-1 text-sm leading-6 text-muted-foreground">{lines.filter(Boolean).map((line) => <p key={line}>{line}</p>)}</div></section> }