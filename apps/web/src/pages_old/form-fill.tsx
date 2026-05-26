"use client";
import { useState, useEffect } from "react";
import {
  API_URL,
  useFetchPublicForm,
  useSubmitResponse,
  getFetchPublicFormQueryKey,
} from "@/lib/mock-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowRight, ArrowLeft, Check, Loader2, CheckCircle, FileText, Lock, KeyRound } from "lucide-react";
import { toast } from "sonner";

export default function FormFill({ params }: { params: { slug: string } }) {
  const { data: form, isLoading, error } = useFetchPublicForm(params.slug, {
    query: {
      enabled: !!params.slug,
      queryKey: getFetchPublicFormQueryKey(params.slug),
    },
  });

  const submitResponse = useSubmitResponse({
    mutation: {
      onSuccess: (data) => {
        setIsSubmitted(true);
        if (data.redirectUrl) {
          setTimeout(() => { window.location.href = data.redirectUrl!; }, 2500);
        }
      },
      onError: () => toast.error("Failed to submit. Please try again."),
    },
  });

  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [touched, setTouched] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [unlockedSlug, setUnlockedSlug] = useState<string | null>(null);

  const theme = form?.theme;
  const primaryColor = theme?.primaryColor || "hsl(236 100% 50%)";
  const bgColor = theme?.backgroundColor || "#f8fafc";
  const textColor = theme?.textColor || "#0f172a";
  const fontFamily = theme?.fontFamily || "inherit";

  useEffect(() => {
    const root = document.documentElement;
    if (theme?.primaryColor) root.style.setProperty("--fill-primary", theme.primaryColor);
    return () => { root.style.removeProperty("--fill-primary"); };
  }, [theme?.primaryColor]);

  // Keyboard: Enter to advance
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag !== "TEXTAREA" && !isSubmitted && form) handleNext();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <FileText className="h-8 w-8 text-slate-400" />
          </div>
          <h1 className="text-2xl font-bold">Form not available</h1>
          <p className="text-slate-500 text-sm">
            This form doesn't exist, has expired, or has reached its response limit.
          </p>
        </div>
      </div>
    );
  }

  const fields = [...(form.fields || [])].sort((a, b) => a.order - b.order);

  if (isSubmitted) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6"
        style={{ backgroundColor: bgColor, color: textColor, fontFamily }}
      >
        <div className="max-w-md w-full text-center space-y-6 animate-in fade-in zoom-in duration-500">
          <div
            className="mx-auto w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
            style={{ backgroundColor: `${primaryColor}20` }}
          >
            <CheckCircle className="h-10 w-10" style={{ color: primaryColor }} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight">Thank you!</h1>
            <p className="text-lg opacity-70 mt-3 leading-relaxed">
              {form.confirmationMessage || "Your response has been recorded successfully."}
            </p>
          </div>
          {form.redirectUrl && (
            <p className="text-sm opacity-50 animate-pulse">Redirecting you shortly…</p>
          )}
          <div className="flex items-center justify-center gap-2 pt-2 opacity-40">
            <FileText className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">Powered by FormCraft</span>
          </div>
        </div>
      </div>
    );
  }

  // Password protection screen
  if ((form as any).passwordRequired && unlockedSlug !== params.slug) {
    const handleUnlock = async () => {
      setIsUnlocking(true);
      setPasswordError(false);
      try {
        const res = await fetch(`${API_URL}/public/forms/${params.slug}?password=${encodeURIComponent(passwordInput)}`, {
          credentials: "include",
        });
        const data = await res.json();
        if (data.passwordRequired) {
          setPasswordError(true);
        } else {
          setUnlockedSlug(params.slug);
          // Force a re-fetch with the password
          window.location.href = `${window.location.pathname}?password=${encodeURIComponent(passwordInput)}`;
        }
      } catch {
        setPasswordError(true);
      } finally {
        setIsUnlocking(false);
      }
    };

    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6"
        style={{ backgroundColor: bgColor, color: textColor, fontFamily }}
      >
        <div className="max-w-md w-full text-center space-y-6">
          <div
            className="mx-auto w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
            style={{ backgroundColor: `${primaryColor}20` }}
          >
            <Lock className="h-10 w-10" style={{ color: primaryColor }} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight">{form.title}</h1>
            <p className="text-lg opacity-70 mt-3 leading-relaxed">
              This form is password protected. Please enter the password to continue.
            </p>
          </div>
          <div className="space-y-3">
            <div className="relative">
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 opacity-40" />
              <Input
                type="password"
                placeholder="Enter password..."
                className={`h-14 pl-12 text-lg rounded-2xl border-2 ${passwordError ? 'border-red-400' : ''}`}
                style={{ borderColor: passwordError ? undefined : `${textColor}20`, color: textColor, backgroundColor: `${textColor}05` }}
                value={passwordInput}
                onChange={(e) => { setPasswordInput(e.target.value); setPasswordError(false); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleUnlock(); }}
                autoFocus
              />
            </div>
            {passwordError && (
              <p className="text-sm text-red-500">Incorrect password. Please try again.</p>
            )}
            <button
              onClick={handleUnlock}
              disabled={isUnlocking || !passwordInput}
              className="w-full h-14 rounded-2xl flex items-center justify-center gap-2 text-base font-bold transition-all hover:opacity-90 shadow-lg disabled:opacity-50"
              style={{
                backgroundColor: primaryColor,
                color: '#fff',
                boxShadow: `0 8px 25px ${primaryColor}40`,
              }}
            >
              {isUnlocking ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Unlock Form <ArrowRight className="h-5 w-5" /></>}
            </button>
          </div>
          <div className="flex items-center justify-center gap-2 pt-2 opacity-40">
            <FileText className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">Powered by FormCraft</span>
          </div>
        </div>
      </div>
    );
  }

  if (fields.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-500">This form has no questions yet.</p>
      </div>
    );
  }

  const currentField = fields[currentStep];
  const isLastStep = currentStep === fields.length - 1;
  const progress = (currentStep / fields.length) * 100;
  const currentAnswer = answers[currentField.id];

  const handleNext = () => {
    setTouched(true);
    if (currentField.isRequired && !currentAnswer && currentAnswer !== 0) {
      toast.warning("This question is required");
      return;
    }
    setTouched(false);
    if (isLastStep) {
      submitResponse.mutate({ formId: form.id, data: { answers } });
    } else {
      setCurrentStep((s) => s + 1);
    }
  };

  const handlePrev = () => {
    setTouched(false);
    setCurrentStep((s) => Math.max(0, s - 1));
  };

  const handleAnswer = (val: any) => {
    setAnswers((prev) => ({ ...prev, [currentField.id]: val }));
  };

  const isRequiredError = touched && currentField.isRequired && !currentAnswer && currentAnswer !== 0;

  const renderField = () => {
    const val = currentAnswer ?? "";
    const inputClass = `text-xl py-6 px-0 border-0 border-b-2 rounded-none shadow-none focus-visible:ring-0 bg-transparent transition-colors placeholder:opacity-40 ${isRequiredError ? "border-red-400" : "border-current/20 focus-visible:border-current/60"}`;

    switch (currentField.type) {
      case "SHORT_TEXT":
        return (
          <Input
            autoFocus
            className={inputClass}
            style={{ color: textColor, borderColor: `${textColor}30` }}
            placeholder={currentField.placeholder || "Type your answer…"}
            value={val}
            onChange={(e) => handleAnswer(e.target.value)}
          />
        );

      case "LONG_TEXT":
        return (
          <Textarea
            autoFocus
            className="text-xl p-4 border-2 rounded-2xl shadow-sm focus-visible:ring-0 resize-none min-h-[140px] bg-white/30 backdrop-blur-sm transition-colors"
            style={{ borderColor: `${textColor}20` }}
            placeholder={currentField.placeholder || "Type your answer…"}
            value={val}
            onChange={(e) => handleAnswer(e.target.value)}
          />
        );

      case "EMAIL":
        return (
          <Input
            autoFocus
            type="email"
            className={inputClass}
            style={{ color: textColor, borderColor: `${textColor}30` }}
            placeholder={currentField.placeholder || "name@example.com"}
            value={val}
            onChange={(e) => handleAnswer(e.target.value)}
          />
        );

      case "NUMBER":
        return (
          <Input
            autoFocus
            type="number"
            className={inputClass}
            style={{ color: textColor, borderColor: `${textColor}30` }}
            placeholder={currentField.placeholder || "0"}
            value={val}
            onChange={(e) => handleAnswer(parseFloat(e.target.value))}
          />
        );

      case "SINGLE_SELECT":
      case "DROPDOWN": {
        const options = (currentField.config as any)?.options || [];
        return (
          <div className="space-y-3 mt-2">
            {options.map((opt: string, i: number) => (
              <button
                key={i}
                type="button"
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all text-left group`}
                style={{
                  borderColor: val === opt ? primaryColor : `${textColor}15`,
                  backgroundColor: val === opt ? `${primaryColor}10` : `${textColor}04`,
                }}
                onClick={() => {
                  handleAnswer(opt);
                  if (!isLastStep) setTimeout(() => setCurrentStep((s) => s + 1), 350);
                }}
              >
                <div
                  className="w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 transition-all"
                  style={{
                    borderColor: val === opt ? primaryColor : `${textColor}25`,
                    backgroundColor: val === opt ? primaryColor : "transparent",
                  }}
                >
                  {val === opt && <Check className="h-4 w-4 text-white" />}
                </div>
                <span className="text-lg font-medium" style={{ color: textColor }}>{opt}</span>
              </button>
            ))}
          </div>
        );
      }

      case "MULTI_SELECT":
      case "CHECKBOX": {
        const opts = (currentField.config as any)?.options || [];
        const arr = Array.isArray(val) ? val : [];
        return (
          <div className="space-y-3 mt-2">
            {opts.map((opt: string, i: number) => {
              const sel = arr.includes(opt);
              return (
                <button
                  key={i}
                  type="button"
                  className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all text-left"
                  style={{
                    borderColor: sel ? primaryColor : `${textColor}15`,
                    backgroundColor: sel ? `${primaryColor}10` : `${textColor}04`,
                  }}
                  onClick={() =>
                    handleAnswer(sel ? arr.filter((x: string) => x !== opt) : [...arr, opt])
                  }
                >
                  <div
                    className="w-8 h-8 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all"
                    style={{
                      borderColor: sel ? primaryColor : `${textColor}25`,
                      backgroundColor: sel ? primaryColor : "transparent",
                    }}
                  >
                    {sel && <Check className="h-4 w-4 text-white" />}
                  </div>
                  <span className="text-lg font-medium" style={{ color: textColor }}>{opt}</span>
                </button>
              );
            })}
          </div>
        );
      }

      case "RATING": {
        const max = (currentField.config as any)?.max || 5;
        return (
          <div className="flex flex-wrap gap-3 mt-4">
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                className="w-14 h-14 rounded-2xl border-2 flex items-center justify-center font-bold text-xl transition-all"
                style={{
                  borderColor: val >= n ? primaryColor : `${textColor}20`,
                  backgroundColor: val >= n ? primaryColor : "transparent",
                  color: val >= n ? "#fff" : textColor,
                  transform: val >= n ? "scale(1.05)" : "scale(1)",
                }}
                onClick={() => {
                  handleAnswer(n);
                  if (!isLastStep) setTimeout(() => setCurrentStep((s) => s + 1), 350);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        );
      }

      case "DATE":
        return (
          <Input
            autoFocus
            type="date"
            className={`text-xl py-6 px-4 border-2 rounded-2xl shadow-sm focus-visible:ring-0 bg-white/30 backdrop-blur-sm transition-colors ${isRequiredError ? "border-red-400" : ""}`}
            style={{ borderColor: isRequiredError ? undefined : `${textColor}20`, color: textColor }}
            value={val}
            onChange={(e) => handleAnswer(e.target.value)}
          />
        );

      case "PHONE":
        return (
          <Input
            autoFocus
            type="tel"
            className={inputClass}
            style={{ color: textColor, borderColor: `${textColor}30` }}
            placeholder={currentField.placeholder || "+1 (555) 000-0000"}
            value={val}
            onChange={(e) => handleAnswer(e.target.value)}
          />
        );

      case "URL":
        return (
          <Input
            autoFocus
            type="url"
            className={inputClass}
            style={{ color: textColor, borderColor: `${textColor}30` }}
            placeholder={currentField.placeholder || "https://example.com"}
            value={val}
            onChange={(e) => handleAnswer(e.target.value)}
          />
        );

      default:
        return <p className="opacity-50">Unsupported field type: {currentField.type}</p>;
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: bgColor, color: textColor, fontFamily }}
    >
      {/* Progress bar */}
      {form.showProgressBar && (
        <div className="h-1 w-full" style={{ backgroundColor: `${textColor}10` }}>
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${progress}%`, backgroundColor: primaryColor }}
          />
        </div>
      )}

      {/* Header */}
      <header className="px-6 py-5 flex items-center justify-between">
        <span className="font-bold text-base opacity-60">{form.title}</span>
        <span className="text-sm font-medium opacity-40">
          {currentStep + 1} / {fields.length}
        </span>
      </header>

      {/* Question */}
      <main className="flex-1 flex flex-col justify-center max-w-2xl w-full mx-auto px-6 pb-24">
        <div className="animate-in slide-in-from-bottom-6 fade-in duration-400 w-full" key={currentStep}>
          {/* Question number + type */}
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-40 mb-4">
            <span>{currentStep + 1}</span>
            <ArrowRight className="h-3 w-3" />
            <span>{currentField.type.replace(/_/g, " ")}</span>
            {currentField.isRequired && <span className="text-red-400 normal-case tracking-normal">Required</span>}
          </div>

          <h2 className="text-3xl sm:text-4xl font-black leading-tight mb-3 tracking-tight">
            {currentField.label}
          </h2>

          {currentField.helpText && (
            <p className="text-lg opacity-60 mb-6 leading-relaxed">{currentField.helpText}</p>
          )}

          {isRequiredError && (
            <p className="text-sm text-red-500 mb-4">Please answer this question to continue.</p>
          )}

          <div className="mt-6">{renderField()}</div>

          {/* Navigation */}
          <div className="flex items-center gap-3 mt-10">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="h-12 px-5 rounded-xl border-2 flex items-center gap-2 text-sm font-semibold transition-all hover:opacity-80"
                style={{ borderColor: `${textColor}20`, color: textColor }}
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              disabled={submitResponse.isPending}
              className="h-12 px-8 rounded-xl flex items-center gap-2 text-base font-bold transition-all hover:opacity-90 hover:-translate-y-0.5 shadow-lg disabled:opacity-50"
              style={{
                backgroundColor: primaryColor,
                color: "#fff",
                boxShadow: `0 8px 25px ${primaryColor}40`,
              }}
            >
              {submitResponse.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isLastStep ? (
                <>Submit <Check className="h-4 w-4" /></>
              ) : (
                <>Next <ArrowRight className="h-4 w-4" /></>
              )}
            </button>
            <span className="ml-auto text-xs opacity-30 font-medium hidden sm:block">
              Press <kbd className="font-mono">Enter ↵</kbd>
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}



