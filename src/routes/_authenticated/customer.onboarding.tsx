import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/customer/onboarding")({
  head: () => ({ meta: [{ title: "Customer account | Aara Insights" }, { name: "description", content: "Your Aara Insights customer account is ready." }, { property: "og:title", content: "Customer account | Aara Insights" }, { property: "og:description", content: "Your Aara Insights customer account is ready." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CustomerOnboarding,
});

function CustomerOnboarding() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => { void (async () => { const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const { data } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(); setName(data?.full_name ?? null); })(); }, []);
  return <main className="grid min-h-screen place-items-center bg-background p-6"><section className="w-full max-w-lg border border-border bg-card p-8"><CheckCircle2 className="text-gold" /><p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-gold">Customer account</p><h1 className="mt-3 text-5xl text-primary">{name ? `Welcome, ${name}.` : "Welcome to AARA INSIGHTS."}</h1><p className="mt-5 text-base leading-7 text-muted-foreground">Your email address is verified and your account is ready.</p><Button className="mt-8" asChild><Link to="/customer/home">Continue</Link></Button></section></main>;
}