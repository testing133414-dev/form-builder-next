"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight, FileText, Sparkles, BarChart3, Users } from "lucide-react";

const PERKS = [
  { icon: Sparkles, text: "Typeform-style form builder" },
  { icon: BarChart3, text: "Real-time analytics & insights" },
  { icon: Users, text: "Unlimited responses, forever free" },
];

export default function Login() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.push("/dashboard");
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-primary to-violet-700 flex-col justify-between p-12 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-16">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <span className="font-extrabold text-xl text-white">FormCraft</span>
          </div>

          <div className="max-w-sm">
            <h1 className="text-4xl font-black text-white leading-tight mb-4">
              Build forms people
              <br />
              actually fill out.
            </h1>
            <p className="text-white/70 text-lg leading-relaxed mb-10">
              Drag-and-drop builder, beautiful themes, and actionable analytics — all in one place.
            </p>

            <div className="space-y-4">
              {PERKS.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-white/90 font-medium">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-white/40 text-sm relative z-10">© 2026 FormCraft</p>

        {/* Background decorations */}
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute top-1/2 right-8 w-40 h-40 rounded-full bg-white/5" />
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-white">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <span className="font-extrabold text-xl text-slate-900">FormCraft</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-black text-slate-900">Welcome back</h2>
            <p className="text-slate-500 mt-2">Sign in to build and manage your forms.</p>
          </div>

          <Button
            size="lg"
            className="w-full h-12 text-base font-semibold rounded-xl shadow-sm"
            onClick={() => login()}
          >
            Continue with Provider
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>

          <p className="mt-6 text-center text-xs text-slate-400 leading-relaxed">
            By continuing, you agree to our Terms of Service and Privacy Policy.
            <br />
            No credit card required.
          </p>
        </div>
      </div>
    </div>
  );
}



