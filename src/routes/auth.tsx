import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { normalizeAuthEmail } from "@/lib/auth-input";

function verificationRedirectUrl() { return `${window.location.origin}/auth/callback`; }

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in | Aara Insights" }, { name: "description", content: "Access your Aara Insights research workspace." }, { property: "og:title", content: "Sign in to Aara Insights" }, { property: "og:description", content: "Access your research workspace." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const [signup, setSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<"entrepreneur" | "customer">("entrepreneur");
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    const normalizedEmail = normalizeAuthEmail(email);
    setEmail(normalizedEmail);
    const result = signup
      ? await supabase.auth.signUp({ email: normalizedEmail, password, options: { data: { full_name: name, account_type: accountType }, emailRedirectTo: verificationRedirectUrl() } })
      : await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    setLoading(false);
    if (result.error) { toast.error(result.error.message); return; }
    if (signup && !result.data.session) { setPendingEmail(normalizedEmail); return; }
    await navigate({ to: "/dashboard" });
  }

  async function resendVerification() {
    const address = normalizeAuthEmail(pendingEmail ?? email);
    if (!address) { toast.error("Enter your email first."); return; }
    setResending(true);
    const { error } = await supabase.auth.resend({ type: "signup", email: address, options: { emailRedirectTo: verificationRedirectUrl() } });
    setResending(false);
    if (error) { toast.error(error.message); return; }
    toast.success("A new verification email has been sent.");
  }

  async function reset() {
    const normalizedEmail = normalizeAuthEmail(email);
    if (!normalizedEmail) { toast.error("Enter your email first."); return; }
    setEmail(normalizedEmail);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error(error.message); else toast.success("Password reset email sent.");
  }

  return <main className="grid min-h-screen bg-background lg:grid-cols-[.9fr_1.1fr]"><section className="hidden bg-primary p-12 lg:flex lg:flex-col lg:justify-between"><Link to="/" className="text-2xl font-bold tracking-[0.12em] text-primary-foreground">AARA INSIGHTS</Link><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Welcome back</p><h1 className="mt-4 max-w-md text-6xl leading-none text-primary-foreground">Better questions lead to better launches.</h1></div><p className="text-sm text-secondary">English · தமிழ்</p></section><section className="flex items-center justify-center p-6"><div className="w-full max-w-md"><Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" /> Back to <span className="font-bold tracking-[0.1em]">AARA INSIGHTS</span></Link><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{pendingEmail ? "Verify your email" : signup ? "Create account" : "Welcome back"}</p><h1 className="mt-3 text-5xl text-primary">{pendingEmail ? "Check your inbox." : signup ? "Start with evidence." : "Your research workspace."}</h1>{pendingEmail ? <section className="mt-8 border border-border bg-card p-5"><p className="text-sm leading-6 text-muted-foreground">We sent a verification link to <span className="font-medium text-foreground">{pendingEmail}</span>. Open it to complete your account setup.</p><Button className="mt-5" type="button" variant="outline" disabled={resending} onClick={() => void resendVerification()}>{resending ? <LoaderCircle className="animate-spin" /> : null}Resend verification email</Button><Button className="mt-3 block h-auto px-0" type="button" variant="link" size="sm" onClick={() => { setPendingEmail(null); setSignup(false); }}>Back to sign in</Button></section> : <><form onSubmit={submit} className="mt-8 space-y-4">{signup && <><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required /><label className="grid gap-2 text-sm font-medium text-foreground">I’m joining as<Select value={accountType} onValueChange={(value) => setAccountType(value as "entrepreneur" | "customer")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="entrepreneur">Entrepreneur</SelectItem><SelectItem value="customer">Customer</SelectItem></SelectContent></Select></label></>}<Input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="Email address" required /><Input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={6} placeholder="Password" required /><Button className="w-full" size="lg" disabled={loading}>{loading ? <LoaderCircle className="animate-spin" /> : null}{signup ? "Create account" : "Sign in"}</Button></form><div className="mt-5 flex justify-between text-sm"><Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => setSignup((current) => !current)}>{signup ? "Already have an account? Sign in" : "New here? Create account"}</Button>{!signup ? <Button type="button" variant="link" size="sm" className="h-auto px-0 text-muted-foreground" onClick={() => void reset()}>Forgot password?</Button> : null}</div></>}</div></section></main>;
}