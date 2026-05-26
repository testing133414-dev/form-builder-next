"use client";
import Link from "next/link"; import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AppLayout } from "@/components/layout/app-layout";
import {
  Check, X, ArrowRight, Sparkles, Zap, Crown, FileText
} from "lucide-react";

const TIERS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Perfect for personal projects and getting started.",
    icon: Zap,
    highlight: false,
    cta: "Get started free",
    features: [
      { text: "3 forms", included: true },
      { text: "100 responses / month", included: true },
      { text: "5 built-in themes", included: true },
      { text: "Basic analytics", included: true },
      { text: "Public & unlisted forms", included: true },
      { text: "CSV export", included: false },
      { text: "Custom domain", included: false },
      { text: "Priority support", included: false },
    ],
  },
  {
    name: "Pro",
    price: "$12",
    period: "/month",
    description: "For creators who need more power and flexibility.",
    icon: Sparkles,
    highlight: true,
    badge: "Most Popular",
    cta: "Start Pro trial",
    features: [
      { text: "Unlimited forms", included: true },
      { text: "10,000 responses / month", included: true },
      { text: "All themes", included: true },
      { text: "Advanced analytics", included: true },
      { text: "Public & unlisted forms", included: true },
      { text: "CSV export", included: true },
      { text: "Custom domain", included: false },
      { text: "Priority support", included: true },
    ],
  },
  {
    name: "Team",
    price: "$49",
    period: "/month",
    description: "For teams that need collaboration and custom branding.",
    icon: Crown,
    highlight: false,
    cta: "Contact sales",
    features: [
      { text: "Unlimited forms", included: true },
      { text: "Unlimited responses", included: true },
      { text: "All themes + custom themes", included: true },
      { text: "Advanced analytics", included: true },
      { text: "Public & unlisted forms", included: true },
      { text: "CSV export", included: true },
      { text: "Custom domain", included: true },
      { text: "Priority support", included: true },
    ],
  },
];

const COMPARISON_ROWS = [
  { label: "Forms", free: "3", pro: "Unlimited", team: "Unlimited" },
  { label: "Responses / month", free: "100", pro: "10,000", team: "Unlimited" },
  { label: "Themes", free: "5", pro: "All", team: "All + Custom" },
  { label: "Analytics", free: "Basic", pro: "Advanced", team: "Advanced" },
  { label: "CSV Export", free: false, pro: true, team: true },
  { label: "Custom Domain", free: false, pro: false, team: true },
  { label: "Password Protection", free: false, pro: true, team: true },
  { label: "API Access", free: false, pro: true, team: true },
];

export default function Pricing() {
  const { user } = useAuth();
  const router = useRouter();

  return (
    <AppLayout>
      <div className="min-h-screen bg-white">
        {/* Hero */}
        <section className="relative overflow-hidden bg-white pt-16 pb-20 border-b">
          <div
            className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
            aria-hidden="true"
          >
            <div
              className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary to-violet-400 opacity-15 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"
              style={{ clipPath: "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)" }}
            />
          </div>

          <div className="mx-auto max-w-7xl px-6 text-center">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">
              Pricing
            </Badge>
            <h1 className="text-5xl font-black tracking-tight text-slate-900 sm:text-6xl leading-[1.1]">
              Simple, transparent
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-violet-600">
                pricing.
              </span>
            </h1>
            <p className="mt-6 text-xl text-slate-600 max-w-2xl mx-auto">
              Start free, upgrade when you need more. No hidden fees, no surprises.
              Cancel anytime.
            </p>
          </div>
        </section>

        {/* Pricing cards */}
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`relative rounded-2xl border-2 p-8 flex flex-col transition-all ${
                    tier.highlight
                      ? "border-primary bg-primary/[0.02] shadow-xl shadow-primary/10 scale-[1.02] z-10"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-lg"
                  }`}
                >
                  {tier.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary text-white px-4 py-1 text-xs font-bold shadow-lg shadow-primary/25">
                        {tier.badge}
                      </Badge>
                    </div>
                  )}

                  <div className="mb-6">
                    <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl mb-4 ${
                      tier.highlight ? "bg-primary/10" : "bg-slate-100"
                    }`}>
                      <tier.icon className={`h-6 w-6 ${tier.highlight ? "text-primary" : "text-slate-600"}`} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">{tier.name}</h3>
                    <p className="text-sm text-slate-500 mt-1">{tier.description}</p>
                  </div>

                  <div className="mb-8">
                    <span className="text-5xl font-black text-slate-900">{tier.price}</span>
                    <span className="text-sm text-slate-500 ml-1">{tier.period}</span>
                  </div>

                  <Button
                    className={`w-full h-12 rounded-xl font-semibold mb-8 ${
                      tier.highlight
                        ? "shadow-lg shadow-primary/25 hover:shadow-xl"
                        : ""
                    }`}
                    variant={tier.highlight ? "default" : "outline"}
                    onClick={() => router.push(user ? "/dashboard" : "/login")}
                  >
                    {tier.cta}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>

                  <div className="space-y-3 flex-1">
                    {tier.features.map((feature) => (
                      <div key={feature.text} className="flex items-center gap-3">
                        {feature.included ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                            <Check className="h-3 w-3 text-emerald-600" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                            <X className="h-3 w-3 text-slate-300" />
                          </div>
                        )}
                        <span className={`text-sm ${feature.included ? "text-slate-700" : "text-slate-400"}`}>
                          {feature.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison table */}
        <section className="py-20 bg-slate-50 border-y">
          <div className="mx-auto max-w-4xl px-6">
            <h2 className="text-3xl font-black text-center text-slate-900 mb-12">
              Compare plans side by side
            </h2>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-slate-50/80">
                    <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-4 px-6">Feature</th>
                    <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-4 px-4">Free</th>
                    <th className="text-center text-xs font-bold uppercase tracking-wider text-primary py-4 px-4 bg-primary/5">Pro</th>
                    <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-4 px-4">Team</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row, idx) => (
                    <tr key={row.label} className={idx < COMPARISON_ROWS.length - 1 ? "border-b border-slate-100" : ""}>
                      <td className="py-3.5 px-6 text-sm font-medium text-slate-700">{row.label}</td>
                      {["free", "pro", "team"].map((plan) => {
                        const val = row[plan as keyof typeof row];
                        return (
                          <td key={plan} className={`py-3.5 px-4 text-center text-sm ${plan === "pro" ? "bg-primary/5" : ""}`}>
                            {typeof val === "boolean" ? (
                              val ? (
                                <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                              ) : (
                                <X className="h-4 w-4 text-slate-300 mx-auto" />
                              )
                            ) : (
                              <span className="font-medium text-slate-700">{val}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="relative isolate overflow-hidden bg-gradient-to-br from-primary to-violet-700 px-6 py-20 rounded-3xl text-center shadow-2xl shadow-primary/30">
              <div className="mx-auto max-w-2xl">
                <h2 className="text-4xl font-black tracking-tight text-white">
                  Ready to create better forms?
                </h2>
                <p className="mt-4 text-lg text-white/75">
                  Join thousands of creators building beautiful, engaging forms with FormCraft.
                </p>
                <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 justify-center">
                  <Button
                    size="lg"
                    className="h-14 px-10 text-base font-semibold bg-white text-primary hover:bg-white/90 rounded-xl shadow-lg transition-all hover:-translate-y-0.5"
                    onClick={() => router.push(user ? "/dashboard" : "/login")}
                  >
                    Start for free <ArrowRight className="ml-2 h-5 w-5" />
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
            <p>© 2026 FormCraft. Built with care.</p>
          </div>
        </footer>
      </div>
    </AppLayout>
  );
}



