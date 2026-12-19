import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, Check, Globe2, GraduationCap, LineChart, LockKeyhole, UsersRound } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/research-studio.png.asset.json";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Aara Insights | Customer research before you invest" }, { name: "description", content: "Bilingual customer research for product founders." }, { property: "og:title", content: "Aara Insights" }, { property: "og:description", content: "Build what customers actually want." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Index,
});

const points = ["Test product decisions before production", "Learn price expectations from people you want to serve", "Turn feedback into a clear next step"];
function Index() {
  const navigate = useNavigate();
  useEffect(() => { void supabase.auth.getUser().then(({ data: { user } }) => { if (user) void navigate({ to: "/dashboard" }); }); }, [navigate]);
  return <main className="min-h-screen overflow-hidden bg-background">
    <nav className="page-shell flex h-20 items-center justify-between border-b border-border">
      <Link to="/" className="text-2xl font-bold tracking-[0.12em] text-primary">AARA INSIGHTS</Link>
       <div className="flex items-center gap-3"><span className="hidden text-sm text-muted-foreground sm:block">English · தமிழ்</span><Button asChild variant="outline"><Link to="/auth">Sign in</Link></Button></div>
    </nav>
    <section className="page-shell grid min-h-[690px] items-center gap-12 py-14 lg:grid-cols-[1.05fr_.95fr]">
       <div className="max-w-xl"><p className="mb-5 text-xs font-bold uppercase tracking-[0.18em] text-gold">Research for considered launches</p><h1 className="text-5xl leading-[0.96] text-primary sm:text-7xl">Build What Customers Actually Want.</h1><p className="mt-7 max-w-lg text-lg leading-8 text-muted-foreground">Replace assumptions with customer evidence. Aara Insights helps product founders research, validate and improve before they invest in production.</p><div className="mt-9 grid max-w-lg gap-3 sm:grid-cols-2"><Button asChild size="lg"><Link to="/auth">Existing user — Sign in <ArrowUpRight /></Link></Button><Button asChild variant="outline" size="lg"><Link to="/auth" search={{ mode: "signup" }}>New user — Create account</Link></Button></div><p className="mt-4 text-sm text-muted-foreground">New customers and entrepreneurs choose their role while creating an account.</p><div className="mt-6 border border-gold/50 bg-card p-4"><div className="flex items-start gap-3"><GraduationCap className="mt-0.5 size-5 shrink-0 text-gold" /><div><p className="font-medium text-primary">Looking for education experiences?</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Open EDU EMPOWER for free learning, scholarship guidance, skills and student progress, or visit the Bright Path demo.</p><div className="mt-3 flex flex-wrap gap-2"><Button asChild size="sm" variant="outline"><Link to="/edu-empower">Open EDU EMPOWER <ArrowUpRight /></Link></Button><Button asChild size="sm" variant="ghost"><Link to="/bright-path-demo">Bright Path demo <ArrowUpRight /></Link></Button></div></div></div></div><div className="mt-10 grid gap-3">{points.map((point) => <p className="flex items-center gap-3 text-sm" key={point}><span className="flex size-6 items-center justify-center rounded-full bg-secondary text-secondary-foreground"><Check className="size-3" /></span>{point}</p>)}</div></div>
      <div className="relative"><div className="absolute -left-5 -top-5 h-full w-full border border-gold" /><img className="relative aspect-[1.03] w-full object-cover" src={heroImage.url} alt="Founder reviewing product research" /><div className="absolute bottom-5 left-5 max-w-xs border border-border bg-card p-4"><p className="font-display text-xl text-primary">Evidence, not instinct.</p><p className="mt-1 text-sm text-muted-foreground">From first idea to your next product version.</p></div></div>
    </section>
    <section className="border-y border-border bg-card"><div className="page-shell grid gap-8 py-16 md:grid-cols-3"><Feature icon={LineChart} title="Meaningful signals" text="See actual response patterns, price ranges and objections." /><Feature icon={UsersRound} title="Respectful participation" text="Easy, mobile-first questionnaires for your customer community." /><Feature icon={LockKeyhole} title="Private by design" text="Your business details and every response stay appropriately protected." /></div></section>
    <footer className="page-shell flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted-foreground"><span>Understand Before You Invest. Validate Before You Launch.</span><span className="flex items-center gap-2"><Globe2 className="size-4" /> English · தமிழ்</span></footer>
  </main>;
}
function Feature({ icon: Icon, title, text }: { icon: typeof LineChart; title: string; text: string }) { return <article><Icon className="mb-5 size-5 text-gold" /><h2 className="text-2xl text-primary">{title}</h2><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p></article>; }