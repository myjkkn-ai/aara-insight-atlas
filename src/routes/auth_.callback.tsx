import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { postVerificationPath, type AccountType } from "@/lib/post-verification";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth_/callback")({
  ssr: false,
  head: () => ({ meta: [{ title: "Email verification | Aara Insights" }, { name: "description", content: "Confirming your Aara Insights account email." }, { property: "og:title", content: "Email verification | Aara Insights" }, { property: "og:description", content: "Confirming your Aara Insights account email." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const started = useRef(false);
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email address…");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user || !user.email_confirmed_at) {
        const linkError = new URLSearchParams(window.location.hash.slice(1)).get("error_description");
        setStatus("error"); setMessage(linkError ?? "This verification link is invalid, expired, or has already been used."); return;
      }
      const [{ data: profile }, { data: business }] = await Promise.all([
        supabase.from("profiles").select("account_type").eq("id", user.id).maybeSingle(),
        supabase.from("businesses").select("id").eq("owner_id", user.id).maybeSingle(),
      ]);
      const accountType: AccountType = profile?.account_type === "entrepreneur" || profile?.account_type === "customer" ? profile.account_type : null;
      setStatus("success"); setMessage("Email verified successfully!");
      await new Promise((resolve) => window.setTimeout(resolve, 800));
      await navigate({ to: postVerificationPath(accountType, Boolean(business)) });
    })();
  }, [navigate]);

  return <main className="grid min-h-screen place-items-center bg-background p-6"><section className="w-full max-w-md border border-border bg-card p-8 text-center">{status === "loading" ? <LoaderCircle className="mx-auto animate-spin text-primary" /> : status === "success" ? <CheckCircle2 className="mx-auto text-gold" /> : null}<p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-gold">AARA INSIGHTS</p><h1 className="mt-3 text-4xl text-primary">{status === "error" ? "We couldn’t verify this link." : message}</h1>{status === "error" ? <Button className="mt-6" asChild variant="outline"><a href="/auth">Return to sign in</a></Button> : null}</section></main>;
}