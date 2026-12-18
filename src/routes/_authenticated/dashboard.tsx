import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { accountHomePath, type AccountType } from "@/lib/account-routing";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Research workspace | Aara Insights" }, { name: "description", content: "Manage product research and campaign progress." }, { property: "og:title", content: "Aara Insights workspace" }, { property: "og:description", content: "Manage product research and campaign progress." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  useEffect(() => { void (async () => { const { data: { user } } = await supabase.auth.getUser(); if (!user) return; const [{ data: profile, error: profileError }, { data: business, error: businessError }] = await Promise.all([supabase.from("profiles").select("account_type").eq("id", user.id).maybeSingle(), supabase.from("businesses").select("id").eq("owner_id", user.id).maybeSingle()]); if (profileError || businessError) return; const accountType: AccountType = profile?.account_type === "entrepreneur" || profile?.account_type === "customer" ? profile.account_type : null; await navigate({ to: accountHomePath(accountType, Boolean(business)) }); })(); }, [navigate]);
  return <main className="grid min-h-screen place-items-center bg-background"><p className="text-sm text-muted-foreground">Opening your AARA INSIGHTS workspace…</p></main>;
}