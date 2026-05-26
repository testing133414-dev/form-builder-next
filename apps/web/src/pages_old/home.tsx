"use client";
import Link from "next/link"; import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import {
  ArrowRight, Sparkles, BarChart3, Zap, Shield, Globe,
  CheckCircle, MousePointerClick, FileText, Users
} from "lucide-react";

const FEATURES = [
  {
    icon: MousePointerClick,
    title: "Drag & Drop Builder",
    description: "Arrange questions visually with a fluid drag-and-drop canvas. No code, no friction.",
    color: "from-violet-500 to-purple-600",
    bg: "bg-violet-50",
    iconColor: "text-violet-600",
  },
  {
    icon: Sparkles,
    title: "One at a Time",
    description: "Typeform-style focus mode keeps respondents engaged — one question, full attention.",
    color: "from-blue-500 to-indigo-600",
    bg: "bg-blue-50",
    iconColor: "text-blue-600",
  },
  {
    icon: BarChart3,
    title: "Real-Time Analytics",
    description: "Completion rates, drop-off points, and field-level insights — updated live.",
    color: "from-emerald-500 to-teal-600",
    bg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
  {
    icon: Globe,
    title: "Beautiful Themes",
    description: "8 handcrafted themes included. Apply with one click — your brand, instantly.",
    color: "from-orange-500 to-amber-600",
    bg: "bg-orange-50",
    iconColor: "text-orange-600",
  },
  {
    icon: Shield,
    title: "Response Controls",
    description: "Set limits, expiry dates, and passwords. Complete control over who can respond.",
    color: "from-rose-500 to-pink-600",
    bg: "bg-rose-50",
    iconColor: "text-rose-600",
  },
  {
    icon: Zap,
    title: "Instant CSV Export",
    description: "Download every answer in one click. Bring your data anywhere.",
    color: "from-cyan-500 to-sky-600",
    bg: "bg-cyan-50",
    iconColor: "text-cyan-600",
  },
];

const STEPS = [
  { number: "01", title: "Create your form", description: "Pick a title, choose a theme, and open the builder in seconds." },
  { number: "02", title: "Add your questions", description: "Drag in 10+ field types — text, selects, ratings, dates, and more." },
  { number: "03", title: "Share your link", description: "Publish and send the unique URL. Responses come in instantly." },
  { number: "04", title: "Analyze & export", description: "View charts, completion rates, and export to CSV in one click." },
];

const STATS = [
  { value: "10+", label: "Field types" },
  { value: "8", label: "Built-in themes" },
  { value: "100%", label: "Free to use" },
  { value: "∞", label: "Responses" },
];

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();

  const onStartBuilding = () => {
    router.push(user ? "/dashboard" : "/login");
  };

  return (
    <div className="flex-1 bg-white overflow-hidden">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-white">
        <div
          className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
          aria-hidden="true"
        >
          <div
            className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary to-violet-400 opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"
            style={{ clipPath: "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)" }}
          />
        </div>

        <div className="mx-auto max-w-7xl px-6 pb-24 pt-16 sm:pb-32 lg:flex lg:px-8 lg:py-28">
          <div className="mx-auto max-w-2xl flex-shrink-0 lg:mx-0 lg:max-w-xl lg:pt-8 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary mb-8">
              <Sparkles className="h-4 w-4" />
              FormCraft — the form builder that respects you
            </div>
            <h1 className="text-5xl font-black tracking-tight text-slate-900 sm:text-6xl lg:text-7xl leading-[1.05]">
              Forms people
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-violet-600">
                actually fill out.
              </span>
            </h1>
            <p className="mt-6 text-xl leading-8 text-slate-600 max-w-lg mx-auto lg:mx-0">
              Build Typeform-style experiences in minutes. Drag-and-drop fields, beautiful themes, real-time analytics — and a public fill experience your respondents will love.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
              <Button
                size="lg"
                className="h-14 px-10 text-base font-semibold rounded-xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all hover:-translate-y-0.5"
                onClick={onStartBuilding}
              >
                Start building free <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className="h-14 px-8 text-base font-medium text-slate-700 hover:text-slate-900"
                onClick={() => router.push("/explore")}
              >
                See live examples →
              </Button>
            </div>
            <div className="mt-10 flex items-center gap-6 justify-center lg:justify-start flex-wrap">
              {[
                "No credit card required",
                "Unlimited responses",
                "Free forever",
              ].map((t) => (
                <span key={t} className="flex items-center gap-1.5 text-sm text-slate-500">
                  <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Hero visual */}
          <div className="mx-auto mt-16 flex max-w-2xl sm:mt-24 lg:ml-10 lg:mr-0 lg:mt-0 lg:max-w-none xl:ml-32 flex-shrink-0">
            <div className="max-w-3xl flex-none sm:max-w-5xl lg:max-w-none">
              <div className="relative w-[520px] h-[420px] rounded-2xl overflow-hidden shadow-2xl border border-slate-200/60 bg-white">
                {/* Mock form builder UI */}
                <div className="absolute inset-0 bg-gradient-to-br from-slate-50 to-white" />
                <div className="relative h-full flex">
                  {/* Left sidebar */}
                  <div className="w-48 border-r bg-white p-4 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Questions</p>
                    {["Name", "Email address", "Rating", "Feedback"].map((q, i) => (
                      <div key={q} className={`flex items-center gap-2 p-2 rounded-lg text-xs ${i === 2 ? "bg-primary/10 border border-primary/20" : "hover:bg-slate-50"}`}>
                        <div className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold ${i === 2 ? "bg-primary text-white" : "bg-slate-100 text-slate-500"}`}>{i + 1}</div>
                        <span className={i === 2 ? "text-primary font-medium" : "text-slate-600"}>{q}</span>
                      </div>
                    ))}
                    <div className="flex items-center gap-2 p-2 rounded-lg border-2 border-dashed border-slate-200 text-[10px] text-slate-400 cursor-pointer hover:border-primary/30 mt-4">
                      <span className="text-lg leading-none">+</span> Add question
                    </div>
                  </div>
                  {/* Center canvas */}
                  <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-white to-slate-50/60">
                    <div className="w-full max-w-[280px] text-center">
                      <div className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mb-2">3 → Rating</div>
                      <h3 className="text-lg font-bold text-slate-900 mb-4">How would you rate your experience?</h3>
                      <div className="flex gap-2 justify-center">
                        {[1,2,3,4,5].map(n => (
                          <div key={n} className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-sm font-bold transition-all ${n <= 4 ? "border-primary bg-primary text-white" : "border-slate-200 text-slate-400"}`}>{n}</div>
                        ))}
                      </div>
                      <div className="mt-6 flex gap-2 justify-center">
                        <div className="h-10 px-5 rounded-xl bg-slate-100 text-slate-400 text-xs flex items-center">Prev</div>
                        <div className="h-10 px-5 rounded-xl bg-primary text-white text-xs flex items-center font-semibold">Next →</div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Top bar */}
                <div className="absolute top-0 inset-x-0 h-10 bg-white border-b flex items-center px-4 gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="flex-1 text-center text-[11px] font-medium text-slate-400">Customer Feedback Survey</div>
                  <div className="text-[10px] bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">Published</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          className="absolute inset-x-0 top-[calc(100%-13rem)] -z-10 transform-gpu overflow-hidden blur-3xl sm:top-[calc(100%-30rem)]"
          aria-hidden="true"
        >
          <div
            className="relative left-[calc(50%+3rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 bg-gradient-to-tr from-primary to-violet-400 opacity-15 sm:left-[calc(50%+36rem)] sm:w-[72.1875rem]"
            style={{ clipPath: "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)" }}
          />
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-y bg-slate-50">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-4xl font-black text-slate-900 tabular-nums">{s.value}</div>
                <div className="mt-1 text-sm text-slate-500 font-medium">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">Features</Badge>
            <h2 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
              Everything you need,<br />nothing you don't.
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              A precision instrument that still feels warm. Dense where density earns its place.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group relative rounded-2xl border border-slate-200/80 bg-white p-6 hover:border-slate-300 hover:shadow-lg transition-all duration-200"
              >
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${f.bg} mb-5`}>
                  <f.icon className={`h-6 w-6 ${f.iconColor}`} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 bg-slate-50 border-y">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">How it works</Badge>
            <h2 className="text-4xl font-black tracking-tight text-slate-900">
              From zero to live in minutes.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.number} className="relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-6 left-[60%] w-full h-px bg-gradient-to-r from-slate-300 to-transparent" />
                )}
                <div className="flex flex-col gap-4">
                  <div className="text-4xl font-black text-primary/20 font-mono">{step.number}</div>
                  <h3 className="text-lg font-bold text-slate-900">{step.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="relative isolate overflow-hidden bg-gradient-to-br from-primary to-violet-700 px-6 py-20 rounded-3xl text-center shadow-2xl shadow-primary/30">
            <div className="mx-auto max-w-2xl">
              <h2 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                Start building for free.
              </h2>
              <p className="mt-4 text-lg text-white/75">
                No credit card. No time limit. Just great forms.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 justify-center">
                <Button
                  size="lg"
                  className="h-14 px-10 text-base font-semibold bg-white text-primary hover:bg-white/90 rounded-xl shadow-lg transition-all hover:-translate-y-0.5"
                  onClick={onStartBuilding}
                >
                  Create your first form <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  className="h-14 px-8 text-base text-white/80 hover:text-white hover:bg-white/10"
                  onClick={() => router.push("/explore")}
                >
                  Browse gallery
                </Button>
              </div>
            </div>
            <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-16 -left-16 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-10">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-primary flex items-center justify-center">
              <FileText className="h-3 w-3 text-white" />
            </div>
            <span className="font-bold text-slate-700">FormCraft</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/explore" className="hover:text-slate-900 transition-colors">Explore</Link>
            <Link href="/pricing" className="hover:text-slate-900 transition-colors">Pricing</Link>
            <Link href="/login" className="hover:text-slate-900 transition-colors">Sign in</Link>
          </div>
          <p>© 2026 FormCraft. Built with care.</p>
        </div>
      </footer>
    </div>
  );
}



