import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Award, Bell, BookOpen, Bot, BriefcaseBusiness, ChevronRight, CircleHelp, Code2, Download,
  GraduationCap, HeartHandshake, LibraryBig, Menu, Moon, Search, Send, Sparkles, Sun, Trophy, Users, X,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { calculateQuizScore, filterEducationCourses, type EducationCourse } from "@/lib/edu-empower";

export const Route = createFileRoute("/edu-empower")({
  head: () => ({
    meta: [
      { title: "EDU EMPOWER | Education for Everyone" },
      { name: "description", content: "A simple, interactive education access experience for learners, families, and volunteers." },
      { property: "og:title", content: "EDU EMPOWER — Education for Everyone" },
      { property: "og:description", content: "Free learning resources, scholarships, skills, and guidance in one simple place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EduEmpower,
});

type Student = { name: string; level: string };
type Scholarship = { title: string; type: string; deadline: string; eligibility: string };

const courses: EducationCourse[] = [
  { id: "math", title: "Maths confidence builder", topic: "School", level: "Class 8–10" },
  { id: "science", title: "Science through everyday life", topic: "School", level: "Class 8–10" },
  { id: "english", title: "English for confidence", topic: "Skills", level: "Beginner" },
  { id: "digital", title: "Digital literacy essentials", topic: "Skills", level: "Beginner" },
  { id: "coding", title: "Coding fundamentals", topic: "Skills", level: "Beginner" },
  { id: "career", title: "Career planning after school", topic: "Career", level: "Class 10–12" },
];
const scholarships: Scholarship[] = [
  { title: "National Learning Support", type: "Government", deadline: "30 September", eligibility: "Students in Class 9–12 with financial need" },
  { title: "Future Skills Scholarship", type: "Private", deadline: "15 October", eligibility: "First-generation college aspirants" },
  { title: "Girls in STEM Fund", type: "Private", deadline: "1 November", eligibility: "Girls exploring science and technology" },
];
const quiz = [
  { question: "Which habit makes revision easier?", options: ["Study a little each day", "Wait until the last day", "Skip difficult topics"], answer: "Study a little each day" },
  { question: "What does a safe password need?", options: ["Your name only", "A mix of letters, numbers and symbols", "One easy word"], answer: "A mix of letters, numbers and symbols" },
  { question: "What should you do when a lesson feels difficult?", options: ["Ask for help", "Stop learning", "Hide the question"], answer: "Ask for help" },
];

function EduEmpower() {
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [student, setStudent] = useState<Student | null>(null);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [registration, setRegistration] = useState({ name: "", level: "School student" });
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All");
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [score, setScore] = useState<number | null>(null);
  const [scholarshipQuery, setScholarshipQuery] = useState("");
  const [selectedScholarship, setSelectedScholarship] = useState<string | null>(null);
  const [volunteerSent, setVolunteerSent] = useState(false);
  const [resource, setResource] = useState<string | null>(null);
  const [chat, setChat] = useState<string[]>(["Hi! I can help you choose a lesson, understand a topic, or find support."]);
  const [message, setMessage] = useState("");
  const [adminOpen, setAdminOpen] = useState(false);
  const [presentation, setPresentation] = useState(false);

  useEffect(() => {
    const savedStudent = window.localStorage.getItem("edu-empower-student");
    const savedProgress = window.localStorage.getItem("edu-empower-progress");
    const savedTheme = window.localStorage.getItem("edu-empower-theme");
    if (savedStudent) setStudent(JSON.parse(savedStudent) as Student);
    if (savedProgress) setProgress(JSON.parse(savedProgress) as Record<string, number>);
    if (savedTheme === "dark") setDark(true);
  }, []);

  const visibleCourses = useMemo(() => filterEducationCourses(courses, query, topic), [query, topic]);
  const visibleScholarships = useMemo(() => scholarships.filter((item) => `${item.title} ${item.type} ${item.eligibility}`.toLowerCase().includes(scholarshipQuery.trim().toLowerCase())), [scholarshipQuery]);
  const averageProgress = Math.round(courses.reduce((sum, item) => sum + (progress[item.id] ?? 0), 0) / courses.length);

  function saveStudent(event: React.FormEvent) {
    event.preventDefault();
    const next = { name: registration.name.trim() || "EDU learner", level: registration.level };
    setStudent(next);
    window.localStorage.setItem("edu-empower-student", JSON.stringify(next));
    setRegistrationOpen(false);
  }
  function completeCourse(id: string) {
    const next = { ...progress, [id]: 100 };
    setProgress(next);
    window.localStorage.setItem("edu-empower-progress", JSON.stringify(next));
  }
  function toggleTheme() {
    const next = !dark;
    setDark(next);
    window.localStorage.setItem("edu-empower-theme", next ? "dark" : "light");
  }
  function replyToChat(event: React.FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (!text) return;
    const value = text.toLowerCase();
    const reply = value.includes("math") ? "Start with Maths confidence builder. Complete one small lesson, then practise the quiz." : value.includes("scholar") ? "Open Scholarships to see eligibility and deadlines. These are clearly marked as example opportunities in this demo." : value.includes("career") ? "Try the Career planning course, then explore college, skills, and exam guidance in Career guidance." : "Choose a course you enjoy, learn for 20 minutes, and use the quiz to check your understanding.";
    setChat((current) => [...current, `You: ${text}`, `EDU Assistant: ${reply}`]);
    setMessage("");
  }

  if (presentation) return <Presentation onExit={() => setPresentation(false)} />;

  return <main className={`min-h-screen ${dark ? "bg-edu-ink text-primary-foreground" : "bg-edu-cloud text-edu-ink"}`}>
    <header className={`sticky top-0 z-20 border-b ${dark ? "border-primary-foreground/15 bg-edu-ink" : "border-edu-sky/20 bg-edu-cloud/95"}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="flex min-w-0 items-center gap-3 text-left" aria-label="EDU EMPOWER home"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-edu-violet text-primary-foreground"><GraduationCap className="size-5" /></span><span className="min-w-0"><strong className="block truncate text-base tracking-wide">EDU EMPOWER</strong><span className="block text-xs opacity-70">Education for Everyone</span></span></button>
        <nav className="hidden items-center gap-5 text-sm font-medium lg:flex"><a href="#learn">Learn</a><a href="#scholarships">Scholarships</a><a href="#library">Library</a><a href="#skills">Skills</a><a href="#support">Support</a></nav>
        <div className="flex shrink-0 items-center gap-1"><Button type="button" size="icon" variant="ghost" aria-label="Toggle dark mode" onClick={toggleTheme}>{dark ? <Sun /> : <Moon />}</Button><Button type="button" size="icon" variant="ghost" aria-label="Open notifications" onClick={() => document.getElementById("reminders")?.scrollIntoView({ behavior: "smooth" })}><Bell /></Button><Button type="button" className="hidden sm:inline-flex" onClick={() => setRegistrationOpen(true)}>{student ? "My dashboard" : "Student access"}</Button><Button type="button" size="icon" variant="ghost" className="lg:hidden" aria-label="Open menu" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X /> : <Menu />}</Button></div>
      </div>
      {menuOpen && <nav className="grid gap-1 border-t border-edu-sky/20 px-5 py-3 text-sm lg:hidden"><a href="#learn" onClick={() => setMenuOpen(false)}>Learn</a><a href="#scholarships" onClick={() => setMenuOpen(false)}>Scholarships</a><a href="#library" onClick={() => setMenuOpen(false)}>Library</a><a href="#skills" onClick={() => setMenuOpen(false)}>Skills</a><a href="#support" onClick={() => setMenuOpen(false)}>Support</a></nav>}
    </header>

    <section className="relative overflow-hidden"><div className="absolute inset-0 bg-linear-to-br from-edu-sky/20 via-edu-cloud to-edu-violet/15" /><div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:py-24"><div className="max-w-2xl"><p className="flex items-center gap-2 text-sm font-bold text-edu-violet"><Sparkles className="size-4" /> FREE LEARNING • SIMPLE SUPPORT</p><h1 className="mt-5 text-5xl font-bold leading-[.96] sm:text-7xl">Education is Every Child’s Right.</h1><p className="mt-6 max-w-xl text-lg leading-8 opacity-80">Free learning paths, scholarship guidance, skill building and caring support—made simple for every learner.</p><div className="mt-8 flex flex-wrap gap-3"><Button type="button" size="lg" className="bg-edu-violet text-primary-foreground hover:bg-edu-violet/90" onClick={() => document.getElementById("learn")?.scrollIntoView({ behavior: "smooth" })}>Start learning <ChevronRight /></Button><Button type="button" size="lg" variant="outline" className="border-edu-sky/30" onClick={() => setRegistrationOpen(true)}>Create student profile</Button></div><p className="mt-4 text-sm opacity-70">This separate EDU EMPOWER experience currently keeps student activity only in this browser.</p></div><div className="grid gap-4 rounded-3xl border border-edu-sky/25 bg-card/80 p-6 shadow-lg"><div className="flex items-center justify-between"><span className="text-sm font-semibold">Your next learning step</span><Award className="text-edu-sun" /></div><div className="rounded-2xl bg-edu-violet p-5 text-primary-foreground"><p className="text-sm opacity-80">Today’s goal</p><p className="mt-1 text-2xl font-bold">Learn • Practise • Grow</p><div className="mt-5 flex items-end gap-2" aria-label="Educational illustration"><span className="h-12 w-9 rounded-t-full bg-edu-sun" /><span className="h-20 w-9 rounded-t-full bg-primary-foreground/70" /><span className="h-16 w-9 rounded-t-full bg-edu-sky" /><BookOpen className="mb-2 ml-auto size-12 text-primary-foreground/80" /></div></div><div className="grid grid-cols-3 gap-3"><Metric value="12k+" label="learners reached" /><Metric value="48" label="free courses" /><Metric value="16" label="scholarship guides" /></div></div></div></section>

    <section className={`border-y ${dark ? "border-primary-foreground/15 bg-primary-foreground/5" : "border-edu-sky/15 bg-card/70"}`}><div className="mx-auto grid max-w-7xl gap-4 px-5 py-8 sm:px-8 md:grid-cols-3"><Action icon={BookOpen} title="1. Learn" text="Choose a short course that fits your level." action="Browse courses" target="learn" /><Action icon={CircleHelp} title="2. Practise" text="Try the daily learning check and see your result." action="Take a quiz" target="quiz" /><Action icon={HeartHandshake} title="3. Get support" text="Find scholarships, resources and mentors." action="Find support" target="scholarships" /></div></section>

    <section id="learn" className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><SectionHeading eyebrow="FREE LEARNING HUB" title="Small steps. Real progress." text="School subjects, skills and career learning in one clear library." /><div className="mt-7 grid gap-3 sm:flex sm:items-center"><label className="relative block min-w-0 sm:max-w-sm sm:flex-1"><Search className="absolute left-3 top-3 size-4 opacity-55" /><Input aria-label="Search learning courses" value={query} onChange={(event) => setQuery(event.target.value)} className="border-edu-sky/25 pl-9" placeholder="Search courses" /></label><div className="flex flex-wrap gap-2">{["All", "School", "Skills", "Career"].map((item) => <Button key={item} type="button" size="sm" variant={topic === item ? "default" : "outline"} className={topic === item ? "bg-edu-sky text-primary-foreground hover:bg-edu-sky/90" : "border-edu-sky/25"} onClick={() => setTopic(item)}>{item}</Button>)}</div></div><div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{visibleCourses.map((course) => { const value = progress[course.id] ?? 0; return <article className={`rounded-2xl border p-5 ${dark ? "border-primary-foreground/15 bg-primary-foreground/5" : "border-edu-sky/20 bg-card"}`} key={course.id}><div className="flex items-start justify-between gap-3"><span className="grid size-10 place-items-center rounded-xl bg-edu-sky/15 text-edu-sky"><BookOpen className="size-5" /></span><span className="text-xs font-semibold text-edu-violet">{course.topic} · {course.level}</span></div><h3 className="mt-5 text-xl font-bold">{course.title}</h3><p className="mt-2 text-sm leading-6 opacity-70">Short, clear lessons with study material and a practice check.</p><div className="mt-6"><div className="flex justify-between text-xs"><span>Progress</span><strong>{value}%</strong></div><Progress value={value} className="mt-2 [&>div]:bg-edu-violet" /><Button type="button" variant="outline" className="mt-4 w-full border-edu-sky/25" onClick={() => completeCourse(course.id)}>{value === 100 ? "Course complete" : "Complete a lesson"}</Button></div></article>; })}</div></section>

    <section id="quiz" className={`${dark ? "bg-primary-foreground/5" : "bg-edu-sky/8"}`}><div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[.8fr_1.2fr]"><div><SectionHeading eyebrow="DAILY PRACTICE" title="Check your understanding." text="Answer three friendly questions. Your result appears straight away." />{score !== null && <div className="mt-6 rounded-2xl border border-edu-sun/50 bg-edu-sun/15 p-4"><strong>{score} of {quiz.length} correct.</strong><p className="mt-1 text-sm">{score === quiz.length ? "Excellent work—keep your learning streak going!" : "Every answer helps you learn. Review and try again tomorrow."}</p></div>}</div><form className={`rounded-3xl border p-6 ${dark ? "border-primary-foreground/15 bg-edu-ink" : "border-edu-sky/20 bg-card"}`} onSubmit={(event) => { event.preventDefault(); setScore(calculateQuizScore(answers, quiz.map((item) => item.answer))); }}>{quiz.map((item, index) => <fieldset key={item.question} className="mb-6"><legend className="font-semibold">{index + 1}. {item.question}</legend><div className="mt-3 grid gap-2">{item.options.map((option) => <label key={option} className="flex cursor-pointer items-center gap-3 rounded-lg border border-edu-sky/15 p-3 text-sm"><input type="radio" name={`edu-question-${index}`} value={option} checked={answers[index] === option} onChange={() => setAnswers((current) => ({ ...current, [index]: option }))} />{option}</label>)}</div></fieldset>)}<Button type="submit" className="bg-edu-violet text-primary-foreground hover:bg-edu-violet/90">See my result</Button></form></div></section>

    <section id="scholarships" className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><SectionHeading eyebrow="SCHOLARSHIP ASSISTANCE" title="Find support you can apply for." text="Search simple eligibility guidance and keep important dates in view." /><div className="mt-7 max-w-md"><Input aria-label="Search scholarships" className="border-edu-sky/25" placeholder="Search scholarships" value={scholarshipQuery} onChange={(event) => setScholarshipQuery(event.target.value)} /></div><div className="mt-7 grid gap-5 md:grid-cols-3">{visibleScholarships.map((item) => <article className={`rounded-2xl border p-5 ${dark ? "border-primary-foreground/15 bg-primary-foreground/5" : "border-edu-sky/20 bg-card"}`} key={item.title}><Award className="size-6 text-edu-violet" /><p className="mt-5 text-xs font-bold text-edu-sky">{item.type.toUpperCase()} · DEADLINE {item.deadline.toUpperCase()}</p><h3 className="mt-2 text-xl font-bold">{item.title}</h3><p className="mt-3 text-sm leading-6 opacity-75">{item.eligibility}</p><Button type="button" variant="outline" className="mt-5 border-edu-sky/25" onClick={() => setSelectedScholarship(item.title)}>View application guidance</Button></article>)}</div>{selectedScholarship && <p className="mt-5 rounded-xl border border-edu-sky/20 bg-edu-sky/10 p-4 text-sm">For <strong>{selectedScholarship}</strong>: collect your identity, education and income documents, check the official provider’s current rules, and apply before the stated deadline. This is sample guidance, not an application submission.</p>}</section>

    <section id="library" className={`${dark ? "bg-primary-foreground/5" : "bg-edu-violet/8"}`}><div className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><SectionHeading eyebrow="FREE DIGITAL LIBRARY" title="Open materials when you need them." text="Sample notes, question papers and learning packs for browser-based practice." /><div className="mt-8 grid gap-4 md:grid-cols-3">{["Class 10 science revision notes", "Mathematics practice paper", "English communication workbook"].map((item) => <article key={item} className={`rounded-2xl border p-5 ${dark ? "border-primary-foreground/15 bg-edu-ink" : "border-edu-violet/20 bg-card"}`}><LibraryBig className="size-6 text-edu-violet" /><h3 className="mt-5 font-bold">{item}</h3><p className="mt-2 text-sm opacity-70">Demo learning material for this interactive prototype.</p><Button type="button" variant="outline" className="mt-5 border-edu-violet/25" onClick={() => setResource(item)}><Download /> Open resource</Button></article>)}</div>{resource && <div className="mt-5 rounded-2xl border border-edu-violet/25 bg-card p-5"><strong>{resource}</strong><p className="mt-2 text-sm opacity-75">This sample resource opens in the experience so learners can practise without downloading personal data.</p><a className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-edu-violet underline" download="edu-empower-study-note.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(`EDU EMPOWER sample study note: ${resource}\n\nThis is a browser-only demo resource.`)}`}>Download sample note <Download className="size-4" /></a></div>}</div></section>

    <section id="skills" className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><SectionHeading eyebrow="SKILL DEVELOPMENT & CAREERS" title="Build skills for what comes next." text="Practical courses and clear pathways after school or college." /><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Feature icon={Code2} title="Digital skills" text="Computer basics, internet safety and coding foundations." /><Feature icon={BookOpen} title="Communication" text="English practice for school, interviews and daily confidence." /><Feature icon={BriefcaseBusiness} title="Career guidance" text="Explore college, vocational learning and growing career paths." /><Feature icon={Trophy} title="Exam preparation" text="Plan your study time for competitive examinations." /></div></section>

    <section id="support" className={`${dark ? "bg-primary-foreground/5" : "bg-edu-sky/8"}`}><div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-2"><div><SectionHeading eyebrow="VOLUNTEER & DONATE MATERIALS" title="Help a learner move forward." text="Mentor, tutor, donate books or share education resources. No payments are collected here." /><form className="mt-7 grid gap-3" onSubmit={(event) => { event.preventDefault(); setVolunteerSent(true); }}><Input aria-label="Volunteer name" placeholder="Your name" required /><Input aria-label="Volunteer email" placeholder="Email address" type="email" required /><Textarea aria-label="Volunteer contribution" placeholder="I can mentor, tutor, donate books or materials…" required /><Button type="submit" className="bg-edu-sky text-primary-foreground hover:bg-edu-sky/90">Share your interest <Send /></Button></form>{volunteerSent && <p className="mt-4 rounded-xl bg-edu-sky/15 p-4 text-sm">Thank you. Your interest is visible only in this browser demo and has not been sent anywhere.</p>}</div><div className={`rounded-3xl border p-6 ${dark ? "border-primary-foreground/15 bg-edu-ink" : "border-edu-sky/20 bg-card"}`}><p className="text-sm font-bold text-edu-violet">AI EDUCATION ASSISTANT</p><h2 className="mt-2 text-3xl font-bold">Ask in simple words.</h2><p className="mt-2 text-sm leading-6 opacity-70">This guide gives predefined, safe learning suggestions and does not store your messages.</p><div className="mt-5 max-h-64 space-y-3 overflow-auto" aria-live="polite">{chat.map((entry, index) => <p key={`${entry}-${index}`} className={entry.startsWith("You:") ? "text-right" : ""}><span className={`inline-block max-w-[90%] rounded-xl px-3 py-2 text-sm ${entry.startsWith("You:") ? "bg-edu-sky text-primary-foreground" : "bg-edu-cloud text-edu-ink"}`}>{entry}</span></p>)}</div><form className="mt-4 flex gap-2" onSubmit={replyToChat}><Input aria-label="Ask the education assistant" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask about maths, scholarships, careers…" /><Button type="submit" size="icon" aria-label="Send message" className="bg-edu-violet text-primary-foreground hover:bg-edu-violet/90"><Send /></Button></form></div></div></section>

    <section id="reminders" className="mx-auto max-w-7xl px-5 py-16 sm:px-8"><div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]"><div><SectionHeading eyebrow="YOUR LEARNING DASHBOARD" title={student ? `Welcome back, ${student.name}.` : "Your dashboard starts here."} text={student ? `${student.level} · your course progress is kept on this device.` : "Create a local student profile to keep progress on this device."} /><div className="mt-6 rounded-2xl border border-edu-sky/20 bg-card p-5"><div className="flex justify-between text-sm"><span>Overall course progress</span><strong>{averageProgress}%</strong></div><Progress value={averageProgress} className="mt-3 h-3 [&>div]:bg-edu-violet" /><p className="mt-3 text-sm opacity-70">Complete a lesson to grow your learning progress and unlock the Course starter badge.</p></div></div><div className={`rounded-2xl border p-5 ${dark ? "border-primary-foreground/15 bg-primary-foreground/5" : "border-edu-sky/20 bg-card"}`}><Bell className="size-6 text-edu-violet" /><h2 className="mt-4 text-xl font-bold">Gentle reminders</h2><p className="mt-2 text-sm leading-6 opacity-70">Tomorrow: try one quiz question. This reminder is shown only while using the demo.</p><Button type="button" variant="outline" className="mt-5 border-edu-sky/25" onClick={() => setAdminOpen(true)}>Open admin demo</Button><Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => setPresentation(true)}>Competition presentation</Button></div></div></section>

    <section className={`${dark ? "border-primary-foreground/15" : "border-edu-sky/15"} border-t`}><div className="mx-auto max-w-3xl px-5 py-16 sm:px-8"><p className="text-center text-sm font-bold text-edu-violet">FAQ</p><h2 className="mt-2 text-center text-3xl font-bold">Useful answers for learners.</h2><Accordion type="single" collapsible className="mt-7">{[["Is EDU EMPOWER free?", "This prototype presents free learning and support pathways. It does not request payment or billing information."], ["Are these scholarships live?", "The listed scholarships are clearly marked as sample guidance. Always verify the official provider’s criteria and deadlines before applying."], ["Where is my progress saved?", "For now, activity is kept only in this browser on this device. It is not a stored student account."]].map(([question, answer], index) => <AccordionItem value={`edu-faq-${index}`} key={question}><AccordionTrigger>{question}</AccordionTrigger><AccordionContent>{answer}</AccordionContent></AccordionItem>)}</Accordion></div></section>
    <footer className="border-t border-edu-sky/15 px-5 py-8 text-center text-sm opacity-75">EDU EMPOWER · Education for Everyone · Separate browser-based education experience</footer>

    {registrationOpen && <div className="fixed inset-0 z-30 grid place-items-center bg-edu-ink/55 p-5"><form className="w-full max-w-md rounded-3xl bg-card p-6 text-edu-ink shadow-xl" onSubmit={saveStudent}><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold text-edu-violet">STUDENT ACCESS</p><h2 className="mt-1 text-2xl font-bold">Create a local profile</h2></div><Button type="button" size="icon" variant="ghost" aria-label="Close student access" onClick={() => setRegistrationOpen(false)}><X /></Button></div><p className="mt-3 text-sm text-muted-foreground">Your name, level and progress stay in this browser only. No account is created yet.</p><div className="mt-5 grid gap-3"><Input aria-label="Student name" required placeholder="Your name" value={registration.name} onChange={(event) => setRegistration((current) => ({ ...current, name: event.target.value }))} /><Input aria-label="Education level" required placeholder="Education level" value={registration.level} onChange={(event) => setRegistration((current) => ({ ...current, level: event.target.value }))} /><Button type="submit" className="bg-edu-violet text-primary-foreground hover:bg-edu-violet/90">Save my local profile</Button></div></form></div>}
    {adminOpen && <div className="fixed inset-0 z-30 grid place-items-center bg-edu-ink/55 p-5"><section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-card p-6 text-edu-ink shadow-xl" aria-labelledby="edu-admin-title"><div className="flex justify-between gap-4"><div><p className="text-sm font-bold text-edu-violet">ADMIN DEMO</p><h2 id="edu-admin-title" className="mt-1 text-2xl font-bold">Learning access overview</h2></div><Button type="button" size="icon" variant="ghost" aria-label="Close admin demo" onClick={() => setAdminOpen(false)}><X /></Button></div><p className="mt-3 text-sm text-muted-foreground">Demo figures only. This screen does not access student accounts or a real administration system.</p><div className="mt-6 grid gap-4 sm:grid-cols-3"><Metric value="12k+" label="demo learners" /><Metric value="48" label="demo courses" /><Metric value={String(Object.values(progress).filter((value) => value === 100).length)} label="courses completed here" /></div></section></div>}
  </main>;
}

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) { return <div><p className="text-sm font-bold text-edu-violet">{eyebrow}</p><h2 className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h2><p className="mt-3 max-w-xl leading-7 opacity-75">{text}</p></div>; }
function Metric({ value, label }: { value: string; label: string }) { return <div><strong className="block text-2xl font-bold text-edu-violet">{value}</strong><span className="text-xs opacity-70">{label}</span></div>; }
function Action({ icon: Icon, title, text, action, target }: { icon: typeof BookOpen; title: string; text: string; action: string; target: string }) { return <article className="rounded-2xl border border-edu-sky/20 bg-card/80 p-5 text-edu-ink"><Icon className="size-5 text-edu-violet" /><h3 className="mt-4 text-xl font-bold">{title}</h3><p className="mt-2 text-sm leading-6 opacity-70">{text}</p><Button type="button" variant="ghost" className="mt-3 px-0 text-edu-violet hover:bg-transparent hover:text-edu-violet/80" onClick={() => document.getElementById(target)?.scrollIntoView({ behavior: "smooth" })}>{action} <ChevronRight /></Button></article>; }
function Feature({ icon: Icon, title, text }: { icon: typeof BookOpen; title: string; text: string }) { return <article className="rounded-2xl border border-edu-violet/20 bg-card p-5"><Icon className="size-6 text-edu-violet" /><h3 className="mt-5 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 opacity-70">{text}</p></article>; }
function Presentation({ onExit }: { onExit: () => void }) { return <main className="grid min-h-screen bg-edu-ink px-6 py-10 text-primary-foreground"><div className="mx-auto flex w-full max-w-6xl flex-col justify-between"><div className="flex items-center justify-between gap-4"><span className="flex items-center gap-2 font-bold"><GraduationCap className="text-edu-sun" /> EDU EMPOWER</span><Button type="button" variant="secondary" onClick={onExit}>Exit presentation</Button></div><section className="my-16 max-w-4xl"><p className="text-sm font-bold tracking-[.18em] text-edu-sun">EDUCATION FOR EVERYONE</p><h1 className="mt-6 text-5xl font-bold leading-none sm:text-8xl">Access, confidence and opportunity for every learner.</h1><p className="mt-8 max-w-2xl text-xl leading-8 text-primary-foreground/75">A simple education platform connecting free learning, scholarship guidance, digital skills, and community support.</p></section><div className="grid gap-4 sm:grid-cols-3"><Metric value="12k+" label="students supported" /><Metric value="48" label="learning courses" /><Metric value="16" label="scholarship guides" /></div></div></main>; }