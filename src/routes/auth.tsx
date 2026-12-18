import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { authenticationErrorMessage, normalizeAuthEmail } from "@/lib/auth-input";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { returnTo?: "product-upload"; mode?: "signup" } => ({ ...(search["returnTo"] === "product-upload" ? { returnTo: "product-upload" as const } : {}), ...(search["mode"] === "signup" ? { mode: "signup" as const } : {}) }),
  head: () => ({ meta: [{ title: "Sign in | Aara Insights" }, { name: "description", content: "Access your Aara Insights research workspace." }, { property: "og:title", content: "Sign in to Aara Insights" }, { property: "og:description", content: "Access your research workspace." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const { returnTo, mode } = Route.useSearch();
  const [signup, setSignup] = useState(mode === "signup");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<"entrepreneur" | "customer">("entrepreneur");

  useEffect(() => { void supabase.auth.getUser().then(({ data: { user } }) => { if (user) void navigate({ to: "/dashboard" }); }); }, [navigate]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    const normalizedEmail = normalizeAuthEmail(email);
    setEmail(normalizedEmail);
    try {
      const result = signup
        ? await supabase.auth.signUp({ email: normalizedEmail, password, options: { data: { full_name: name, account_type: accountType } } })
        : await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (result.error) { toast.error(authenticationErrorMessage(signup ? "signup" : "signin", result.error.message)); return; }
      if (signup && !result.data.session) {
        const { data: sessionResult } = await supabase.auth.getSession();
        if (!sessionResult.session) {
          toast.error("Your account was created, but we could not start your session. Please sign in with your new details.");
          setSignup(false);
          return;
        }
      }
      if (returnTo === "product-upload") await navigate({ to: "/entrepreneur/products", search: { upload: true } });
      else await navigate({ to: "/dashboard" });
    } catch {
      toast.error("We could not reach account access right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function reset() {
    const normalizedEmail = normalizeAuthEmail(email);
    if (!normalizedEmail) { toast.error("Enter your email first."); return; }
    setEmail(normalizedEmail);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error(authenticationErrorMessage("reset", error.message)); else toast.success("If an account matches this email, password reset instructions are on the way.");
  }

  return <main className="grid min-h-screen bg-background lg:grid-cols-[.9fr_1.1fr]"><section className="hidden bg-primary p-12 lg:flex lg:flex-col lg:justify-between"><Link to="/" className="text-2xl font-bold tracking-[0.12em] text-primary-foreground">AARA INSIGHTS</Link><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{signup ? "New user" : "Existing user"}</p><h1 className="mt-4 max-w-md text-6xl leading-none text-primary-foreground">Better questions lead to better launches.</h1></div><p className="text-sm text-secondary">English · தமிழ்</p></section><section className="flex items-center justify-center p-6"><div className="w-full max-w-md"><Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" /> Back to <span className="font-bold tracking-[0.1em]">AARA INSIGHTS</span></Link><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{signup ? "New user — Create account" : "Existing user — Sign in"}</p><h1 className="mt-3 text-5xl text-primary">{signup ? "Start with evidence." : "Your research workspace."}</h1><form onSubmit={submit} className="mt-8 space-y-4">{signup && <><Input aria-label="Your name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required /><label className="grid gap-2 text-sm font-medium text-foreground">I’m joining as<Select value={accountType} onValueChange={(value) => setAccountType(value as "entrepreneur" | "customer")}><SelectTrigger aria-label="Account role"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="entrepreneur">Entrepreneur</SelectItem><SelectItem value="customer">Customer</SelectItem></SelectContent></Select></label></>}<Input aria-label="Email address" value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="Email address" required /><Input aria-label="Password" value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={6} placeholder="Password" required /><Button className="w-full" size="lg" disabled={loading}>{loading ? <LoaderCircle className="animate-spin" /> : null}{signup ? "Create account" : "Sign in"}</Button></form><div className="mt-5 flex justify-between text-sm"><Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => setSignup((current) => !current)}>{signup ? "Existing user? Sign in" : "New user? Create account"}</Button>{!signup ? <Button type="button" variant="link" size="sm" className="h-auto px-0 text-muted-foreground" onClick={() => void reset()}>Forgot password?</Button> : null}</div></div></section></main>;
}