import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  Moon,
  Search,
  Send,
  Sparkles,
  Sun,
  Trophy,
  Users,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { scoreQuizAnswers } from "@/lib/bright-path-demo";

export const Route = createFileRoute("/bright-path-demo")({
  head: () => ({
    meta: [
      { title: "Bright Path Foundation | Education demo" },
      { name: "description", content: "A browser-only education experience with learning tools, quizzes, and community impact." },
      { property: "og:title", content: "Bright Path Foundation" },
      { property: "og:description", content: "A browser-only education experience with learning tools, quizzes, and community impact." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BrightPathDemo,
});

type Learner = { name: string; email: string };
type Course = { id: string; title: string; subject: string; level: string; description: string; progress: number };

const courses: Course[] = [
  { id: "math", title: "Everyday Mathematics", subject: "Mathematics", level: "Foundation", description: "Build confidence with number sense, money, and problem-solving.", progress: 65 },
  { id: "science", title: "Curious Science", subject: "Science", level: "Intermediate", description: "Observe, question, test, and explain the world around you.", progress: 35 },
  { id: "reading", title: "Reading for Tomorrow", subject: "Language", level: "Foundation", description: "Practice comprehension, vocabulary, and expressive reading.", progress: 82 },
  { id: "digital", title: "Digital Essentials", subject: "Technology", level: "Beginner", description: "Learn safe, creative, and practical digital skills.", progress: 10 },
];

const quiz = [
  { question: "Which fraction is equal to one half?", options: ["1/4", "2/4", "3/4"], answer: "2/4" },
  { question: "What is the best first step in a science investigation?", options: ["Ask a question", "Write the conclusion", "Share the result"], answer: "Ask a question" },
  { question: "Which habit supports effective learning?", options: ["Asking for help", "Skipping practice", "Never reviewing"], answer: "Asking for help" },
];

const faqs = [
  ["How does this learning demo work?", "Choose a course, mark a lesson complete, and your progress is kept in this browser on this device."],
  ["Is this a real student account?", "No. This is a free browser-only demonstration. It does not create a real account or send your information anywhere."],
  ["How can I apply for a scholarship?", "Review the scholarship opportunities below and use the demo interest form. A real site would connect this step to the Foundation’s application process."],
];

function BrightPathDemo() {
  const [learner, setLearner] = useState<Learner | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [registration, setRegistration] = useState({ name: "", email: "" });
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("All");
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [score, setScore] = useState<number | null>(null);
  const [dark, setDark] = useState(false);
  const [chat, setChat] = useState<string[]>(["Hello! I can help with courses, scholarships, volunteering, and study habits."]);
  const [message, setMessage] = useState("");
  const [volunteerSent, setVolunteerSent] = useState(false);
  const [scholarshipSent, setScholarshipSent] = useState(false);
  const [presentation, setPresentation] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    const savedLearner = window.localStorage.getItem("bright-path-learner");
    const savedProgress = window.localStorage.getItem("bright-path-progress");
    const savedTheme = window.localStorage.getItem("bright-path-theme");
    if (savedLearner) setLearner(JSON.parse(savedLearner) as Learner);
    if (savedProgress) setProgress(JSON.parse(savedProgress) as Record<string, number>);
    if (savedTheme === "dark") setDark(true);
  }, []);

  const visibleCourses = useMemo(() => courses.filter((course) => {
    const matchesSubject = subject === "All" || course.subject === subject;
    const searchable = `${course.title} ${course.subject} ${course.level}`.toLowerCase();
    return matchesSubject && searchable.includes(query.toLowerCase());
  }), [query, subject]);

  const averageProgress = Math.round(courses.reduce((total, course) => total + (progress[course.id] ?? course.progress), 0) / courses.length);

  function register(event: React.FormEvent) {
    event.preventDefault();
    const nextLearner = { name: registration.name.trim() || "Bright Path Learner", email: registration.email.trim() };
    setLearner(nextLearner);
    window.localStorage.setItem("bright-path-learner", JSON.stringify(nextLearner));
    setAuthOpen(false);
  }

  function completeLesson(id: string) {
    const next = { ...progress, [id]: 100 };
    setProgress(next);
    window.localStorage.setItem("bright-path-progress", JSON.stringify(next));
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    window.localStorage.setItem("bright-path-theme", next ? "dark" : "light");
  }

  function scoreQuiz() {
    setScore(scoreQuizAnswers(answers, quiz.map((item) => item.answer)));
  }

  function sendChat(event: React.FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (!text) return;
    const normalized = text.toLowerCase();
    const reply = normalized.includes("scholar") ? "Our scholarship section lists opportunities and eligibility. Choose an opportunity to register your interest." : normalized.includes("volunteer") ? "Volunteers can support tutoring, mentoring, and community learning events. Use the volunteer form to join the demo." : normalized.includes("quiz") ? "Open the learning check to answer three questions and receive your score instantly." : "Try choosing a course, completing a lesson, or exploring the community impact dashboard.";
    setChat((current) => [...current, `You: ${text}`, `Bright Path guide: ${reply}`]);
    setMessage("");
  }

  if (presentation) return <PresentationMode onExit={() => setPresentation(false)} />;

  return <main className={`min-h-screen ${dark ? "bg-primary text-primary-foreground" : "bg-background text-foreground"}`}>
    <header className={`sticky top-0 z-10 border-b ${dark ? "border-primary-foreground/20 bg-primary" : "border-border bg-background"}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex items-center gap-2 text-left" aria-label="Bright Path home"><span className="grid size-9 place-items-center rounded-full bg-gold text-primary"><GraduationCap className="size-5" /></span><span><strong className="block font-display text-xl leading-none">Bright Path</strong><span className="text-xs opacity-70">Foundation</span></span></button>
        <nav className="hidden items-center gap-5 text-sm md:flex"><a href="#learn">Learn</a><a href="#scholarships">Scholarships</a><a href="#impact">Impact</a><a href="#connect">Connect</a><button type="button" className="underline-offset-4 hover:underline" onClick={() => setAdminOpen(true)}>Admin demo</button></nav>
        <div className="flex items-center gap-2"><Button type="button" size="icon" variant="ghost" onClick={toggleTheme} aria-label="Toggle dark mode">{dark ? <Sun /> : <Moon />}</Button><Button type="button" variant={dark ? "secondary" : "default"} onClick={() => setAuthOpen(true)}>{learner ? learner.name.split(" ")[0] ?? "Dashboard" : "Student login"}</Button></div>
      </div>
    </header>

    <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:py-24">
      <div className="max-w-2xl"><p className="mb-4 flex items-center gap-2 text-sm font-semibold text-gold"><Sparkles className="size-4" /> A free interactive education demo</p><h1 className="font-display text-5xl leading-[.95] sm:text-7xl">Every learner deserves a bright path forward.</h1><p className="mt-6 max-w-xl text-lg leading-8 opacity-75">Choose one simple next step: learn, practise, or find support.</p><div className="mt-8 flex flex-wrap gap-3"><Button type="button" size="lg" onClick={() => document.getElementById("learn")?.scrollIntoView({ behavior: "smooth" })}>Start learning <ChevronRight /></Button><Button type="button" size="lg" variant="outline" onClick={() => setAuthOpen(true)}>{learner ? "Open my learning" : "Start as student"}</Button></div><p className="mt-4 text-sm opacity-70">All interactions stay in this browser. No real account or application is created.</p></div>
      <div className={`grid gap-4 p-6 ${dark ? "border border-primary-foreground/20 bg-primary-foreground/10" : "panel-line"}`}><div className="flex items-center justify-between"><span className="text-sm font-medium">Your learning path</span><Award className="text-gold" /></div><div><div className="flex justify-between text-sm"><span>Course progress</span><span>{averageProgress}%</span></div><Progress value={averageProgress} className="mt-2" /></div><div className="grid grid-cols-3 gap-3 pt-3"><Metric label="Learners" value="2,840" /><Metric label="Hours learned" value="18k" /><Metric label="Mentors" value="126" /></div></div>
    </section>

    <section className={`border-y ${dark ? "border-primary-foreground/20 bg-primary-foreground/5" : "border-border bg-card"}`} aria-label="Quick learning actions"><div className="mx-auto max-w-7xl px-5 py-8 sm:px-8"><p className="text-sm font-semibold text-gold">Start here</p><h2 className="mt-2 font-display text-3xl">Three easy ways to use Bright Path.</h2><div className="mt-6 grid gap-4 md:grid-cols-3"><QuickAction icon={BookOpen} title="1. Learn" text="Pick a subject and complete one lesson." action="Browse courses" onClick={() => document.getElementById("learn")?.scrollIntoView({ behavior: "smooth" })} dark={dark} /><QuickAction icon={CircleHelp} title="2. Practise" text="Answer three simple questions and see your score." action="Take the quiz" onClick={() => document.getElementById("quiz")?.scrollIntoView({ behavior: "smooth" })} dark={dark} /><QuickAction icon={Award} title="3. Get support" text="Explore scholarships and community help." action="View support" onClick={() => document.getElementById("scholarships")?.scrollIntoView({ behavior: "smooth" })} dark={dark} /></div></div></section>

    <section id="learn" className={`border-y py-16 ${dark ? "border-primary-foreground/20 bg-primary-foreground/5" : "border-border bg-card"}`}><div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-gold">Learning library</p><h2 className="mt-2 font-display text-4xl">Find your next lesson.</h2></div><div className="flex flex-wrap gap-2"><label className="relative"><Search className="absolute left-3 top-2.5 size-4 opacity-60" /><Input aria-label="Search courses" value={query} onChange={(event) => setQuery(event.target.value)} className="w-52 pl-9" placeholder="Search courses" /></label>{["All", "Mathematics", "Science", "Language", "Technology"].map((item) => <Button key={item} type="button" size="sm" variant={subject === item ? "default" : "outline"} onClick={() => setSubject(item)}>{item}</Button>)}</div></div><div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">{visibleCourses.map((course) => { const value = progress[course.id] ?? course.progress; return <article key={course.id} className={`flex flex-col p-5 ${dark ? "border border-primary-foreground/20 bg-primary" : "panel-line"}`}><BookOpen className="size-5 text-gold" /><p className="mt-5 text-xs font-semibold uppercase tracking-wide text-gold">{course.subject} · {course.level}</p><h3 className="mt-2 font-display text-2xl">{course.title}</h3><p className="mt-2 text-sm leading-6 opacity-70">{course.description}</p><div className="mt-auto pt-6"><div className="flex justify-between text-xs"><span>Progress</span><span>{value}%</span></div><Progress value={value} className="mt-2" /><Button type="button" className="mt-4 w-full" variant="outline" onClick={() => completeLesson(course.id)}>{value === 100 ? "Lesson complete" : "Complete a lesson"}</Button></div></article>; })}</div></div></section>

    <section id="quiz" className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[.9fr_1.1fr]"><div><p className="text-sm font-semibold text-gold">Learning check</p><h2 className="mt-2 font-display text-4xl">Put your knowledge to work.</h2><p className="mt-3 max-w-md leading-7 opacity-70">Choose one answer per question. Your score appears immediately and stays visible only during this visit.</p>{score !== null && <div className="mt-6 border border-gold bg-secondary p-4 text-secondary-foreground"><strong>{score} of {quiz.length} correct.</strong> {score === quiz.length ? "Wonderful work!" : "Review the lessons and try again whenever you are ready."}</div>}</div><form className={`p-6 ${dark ? "border border-primary-foreground/20 bg-primary-foreground/10" : "panel-line"}`} onSubmit={(event) => { event.preventDefault(); scoreQuiz(); }}>{quiz.map((item, index) => <fieldset className="mb-6" key={item.question}><legend className="font-medium">{index + 1}. {item.question}</legend><div className="mt-3 grid gap-2">{item.options.map((option) => <label className="flex cursor-pointer items-center gap-2 text-sm" key={option}><input type="radio" name={`question-${index}`} value={option} checked={answers[index] === option} onChange={() => setAnswers((current) => ({ ...current, [index]: option }))} />{option}</label>)}</div></fieldset>)}<Button type="submit">Score my quiz</Button></form></section>

    <section id="scholarships" className={`py-16 ${dark ? "bg-primary-foreground/5" : "bg-muted/50"}`}><div className="mx-auto max-w-7xl px-5 sm:px-8"><p className="text-sm font-semibold text-gold">Scholarships</p><h2 className="mt-2 font-display text-4xl">Support for determined learners.</h2><div className="mt-8 grid gap-5 md:grid-cols-3">{[["Learning Access Award", "Learning materials and connectivity support", "For students beginning secondary education"], ["Future Maker Scholarship", "Tuition support and mentoring", "For learners exploring technical pathways"], ["Community Champion Grant", "Support for student-led community projects", "For teams creating local change"]].map(([title, detail, eligibility]) => <article key={title} className={`p-5 ${dark ? "border border-primary-foreground/20 bg-primary" : "panel-line"}`}><Award className="size-6 text-gold" /><h3 className="mt-5 font-display text-2xl">{title}</h3><p className="mt-2 text-sm opacity-75">{detail}</p><p className="mt-4 text-xs font-medium text-gold">{eligibility}</p><Button type="button" className="mt-5" variant="outline" onClick={() => setScholarshipSent(true)}>Register interest</Button></article>)}</div>{scholarshipSent && <p className="mt-5 flex items-center gap-2 text-sm text-gold"><CheckCircle2 className="size-4" />Interest recorded for this browser-only demo. A real application was not submitted.</p>}</div></section>

    <section id="impact" className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-gold">Impact dashboard</p><h2 className="mt-2 font-display text-4xl">Progress that reaches beyond the classroom.</h2></div><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => setAdminOpen(true)}><LayoutDashboard /> Admin demo</Button><Button type="button" variant="outline" onClick={() => setPresentation(true)}><Trophy /> Open presentation</Button></div></div><div className="mt-8 grid gap-5 md:grid-cols-4"><ImpactCard icon={Users} value="2,840" label="students reached" /><ImpactCard icon={BookOpen} value="18,420" label="learning hours" /><ImpactCard icon={HeartHandshake} value="126" label="active volunteers" /><ImpactCard icon={GraduationCap} value="91%" label="course confidence" /></div><div className={`mt-6 p-6 ${dark ? "border border-primary-foreground/20 bg-primary-foreground/10" : "panel-line"}`}><div className="flex justify-between text-sm"><span>Community learning goal</span><strong>72%</strong></div><Progress value={72} className="mt-3 h-3" /><p className="mt-3 text-sm opacity-70">Demo figures illustrate how an impact dashboard could make collective progress easy to understand.</p></div></section>

    <section id="connect" className={`border-t py-16 ${dark ? "border-primary-foreground/20 bg-primary-foreground/5" : "border-border bg-card"}`}><div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-2"><div><p className="text-sm font-semibold text-gold">Volunteer with us</p><h2 className="mt-2 font-display text-4xl">Share what you know.</h2><p className="mt-3 max-w-md leading-7 opacity-70">Tutoring, mentoring, event support, and creative workshops all make a difference.</p><form className="mt-6 grid gap-3" onSubmit={(event) => { event.preventDefault(); setVolunteerSent(true); }}><Input aria-label="Volunteer name" required placeholder="Your name" /><Input aria-label="Volunteer email" required type="email" placeholder="Email address" /><Textarea aria-label="Volunteer interest" required placeholder="How would you like to help?" /><Button type="submit">Send volunteer interest <Send /></Button></form>{volunteerSent && <p className="mt-4 text-sm text-gold">Thank you. Your demo interest was saved only in this screen, not submitted anywhere.</p>}</div><div className={`p-6 ${dark ? "border border-primary-foreground/20 bg-primary" : "panel-line"}`}><p className="text-sm font-semibold text-gold">Bright Path guide</p><h2 className="mt-2 font-display text-3xl">Ask a learning question.</h2><div className="mt-5 max-h-56 space-y-3 overflow-auto text-sm">{chat.map((entry, index) => <p className={entry.startsWith("You:") ? "text-right" : ""} key={`${entry}-${index}`}><span className={`inline-block rounded-md px-3 py-2 ${entry.startsWith("You:") ? "bg-secondary text-secondary-foreground" : "bg-muted text-foreground"}`}>{entry}</span></p>)}</div><form className="mt-4 flex gap-2" onSubmit={sendChat}><Input aria-label="Ask the guide" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask about learning..." /><Button type="submit" size="icon" aria-label="Send message"><Send /></Button></form></div></div></section>

    <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8"><p className="text-center text-sm font-semibold text-gold">Frequently asked questions</p><h2 className="mt-2 text-center font-display text-4xl">Helpful answers, ready when you are.</h2><Accordion type="single" collapsible className="mt-7">{faqs.map(([question, answer], index) => <AccordionItem value={`faq-${index}`} key={question}><AccordionTrigger>{question}</AccordionTrigger><AccordionContent>{answer}</AccordionContent></AccordionItem>)}</Accordion></section>

    <footer className={`border-t px-5 py-8 text-center text-sm ${dark ? "border-primary-foreground/20" : "border-border"}`}>Bright Path Foundation demo · Free browser-only interactions · <button type="button" className="underline" onClick={() => setPresentation(true)}>Competition presentation mode</button></footer>

    {authOpen && <div className="fixed inset-0 z-20 grid place-items-center bg-primary/50 p-5"><form className="w-full max-w-md bg-background p-6 text-foreground shadow-lg" onSubmit={register}><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-gold">Student demo access</p><h2 className="mt-1 font-display text-3xl">Create your local profile.</h2></div><Button type="button" variant="ghost" size="sm" onClick={() => setAuthOpen(false)}>Close</Button></div><p className="mt-3 text-sm text-muted-foreground">This is not a real login. Your name and course progress stay only in this browser.</p><div className="mt-5 grid gap-3"><Input aria-label="Student name" required value={registration.name} onChange={(event) => setRegistration((current) => ({ ...current, name: event.target.value }))} placeholder="Your name" /><Input aria-label="Student email" required type="email" value={registration.email} onChange={(event) => setRegistration((current) => ({ ...current, email: event.target.value }))} placeholder="Email address" /><Button type="submit">Enter student dashboard</Button></div></form></div>}
    {adminOpen && <div className="fixed inset-0 z-20 grid place-items-center bg-primary/50 p-5"><section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-background p-6 text-foreground shadow-lg" aria-labelledby="admin-demo-title"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-gold">Admin demo dashboard</p><h2 id="admin-demo-title" className="mt-1 font-display text-3xl">Community learning overview</h2></div><Button type="button" variant="ghost" size="sm" onClick={() => setAdminOpen(false)}>Close</Button></div><p className="mt-3 text-sm text-muted-foreground">Illustrative figures only. This screen does not access learner data or a real administration system.</p><div className="mt-6 grid gap-4 sm:grid-cols-3"><ImpactCard icon={Users} value="2,840" label="demo learners" /><ImpactCard icon={BookOpen} value="18,420" label="demo study hours" /><ImpactCard icon={HeartHandshake} value="126" label="demo volunteers" /></div><div className="mt-6 rounded-md bg-muted p-4"><div className="flex justify-between text-sm"><span>Courses completed in the browser</span><strong>{Object.values(progress).filter((value) => value === 100).length}</strong></div><p className="mt-2 text-xs text-muted-foreground">This number reflects only the courses marked complete in the current browser demo.</p></div></section></div>}
  </main>;
}

function Metric({ label, value }: { label: string; value: string }) { return <div><strong className="block font-display text-2xl">{value}</strong><span className="text-xs opacity-70">{label}</span></div>; }
function QuickAction({ icon: Icon, title, text, action, onClick, dark }: { icon: typeof BookOpen; title: string; text: string; action: string; onClick: () => void; dark: boolean }) { return <article className={`p-5 ${dark ? "border border-primary-foreground/20 bg-primary" : "panel-line"}`}><Icon className="size-5 text-gold" /><h3 className="mt-4 font-display text-2xl">{title}</h3><p className="mt-2 text-sm leading-6 opacity-70">{text}</p><Button type="button" className="mt-5" variant="outline" onClick={onClick}>{action} <ChevronRight /></Button></article>; }
function ImpactCard({ icon: Icon, value, label }: { icon: typeof Users; value: string; label: string }) { return <article className="panel-line p-5"><Icon className="size-5 text-gold" /><strong className="mt-6 block font-display text-4xl">{value}</strong><span className="mt-1 block text-sm text-muted-foreground">{label}</span></article>; }
function PresentationMode({ onExit }: { onExit: () => void }) { return <main className="grid min-h-screen bg-primary px-6 py-10 text-primary-foreground"><div className="mx-auto flex w-full max-w-6xl flex-col justify-between"><div className="flex justify-between gap-4"><span className="flex items-center gap-2 text-gold"><GraduationCap /> Bright Path Foundation</span><Button type="button" variant="secondary" onClick={onExit}>Exit presentation</Button></div><section className="my-16 max-w-4xl"><p className="text-sm font-semibold uppercase tracking-[.2em] text-gold">Competition presentation</p><h1 className="mt-6 font-display text-6xl leading-none sm:text-8xl">Education access that turns potential into possibility.</h1><p className="mt-8 max-w-2xl text-xl leading-8 text-primary-foreground/75">A connected learning experience bringing courses, scholarship pathways, community support, and measurable impact together.</p></section><div className="grid gap-4 sm:grid-cols-3"><Metric label="students supported" value="2,840" /><Metric label="learning hours" value="18,420" /><Metric label="community mentors" value="126" /></div></div></main>; }