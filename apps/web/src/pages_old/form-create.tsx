"use client";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateForm, useListThemes } from "@/lib/mock-api";
import { AppLayout } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { toast } from "sonner";
import { ArrowLeft, Loader2, FileText, CheckCircle } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  description: z.string().max(500).optional(),
  themeId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function FormCreate() {
  const router = useRouter();
  const { data: themes, isLoading: themesLoading } = useListThemes();

  const createForm = useCreateForm({
    mutation: {
      onSuccess: (data) => {
        toast.success("Form created! Taking you to the builder…");
        router.push(`/forms/${data.id}/edit`);
      },
      onError: () => toast.error("Failed to create form"),
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", description: "", themeId: "" },
  });

  const watchedThemeId = form.watch("themeId");
  const selectedTheme = themes?.find((t) => t.id === watchedThemeId);

  function onSubmit(values: FormValues) {
    createForm.mutate({
      data: {
        title: values.title,
        description: values.description,
        themeId: values.themeId || undefined,
        visibility: "UNLISTED",
      },
    });
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50/40">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10">
          <Button
            variant="ghost"
            className="mb-8 -ml-2 text-slate-600 hover:text-slate-900"
            onClick={() => router.push("/dashboard")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
          </Button>

          <div className="mb-8">
            <h1 className="text-3xl font-black text-slate-900">Create a new form</h1>
            <p className="text-slate-500 mt-1.5 text-sm">
              Set a title, pick a theme, then head into the builder to add your questions.
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Title */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-semibold text-slate-700">
                        Form title <span className="text-red-500">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Customer Feedback Survey"
                          className="mt-1.5 h-12 text-base rounded-xl border-slate-200 focus-visible:ring-primary"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Description */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-semibold text-slate-700">
                        Description <span className="text-slate-400 font-normal">(optional)</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Briefly describe what this form is for…"
                          className="mt-1.5 rounded-xl border-slate-200 resize-none min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-slate-400">
                        Shown at the start of your form to give respondents context.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Theme picker */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
                <FormField
                  control={form.control}
                  name="themeId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-semibold text-slate-700">
                        Theme <span className="text-slate-400 font-normal">(optional)</span>
                      </FormLabel>
                      <FormDescription className="text-xs text-slate-400 mb-4">
                        Choose a visual style for your form. You can change this later in the builder.
                      </FormDescription>

                      {themesLoading ? (
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <Loader2 className="h-4 w-4 animate-spin" /> Loading themes…
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {/* No theme option */}
                          <button
                            type="button"
                            onClick={() => field.onChange("")}
                            className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                              !field.value
                                ? "border-primary bg-primary/5"
                                : "border-slate-200 hover:border-slate-300 bg-slate-50"
                            }`}
                          >
                            {!field.value && (
                              <CheckCircle className="absolute top-2 right-2 h-4 w-4 text-primary" />
                            )}
                            <div className="w-8 h-8 rounded-lg bg-slate-200 mb-2 flex items-center justify-center">
                              <FileText className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="text-xs font-semibold text-slate-700">Default</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Clean & minimal</p>
                          </button>

                          {themes?.map((theme) => (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() => field.onChange(theme.id)}
                              className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                                field.value === theme.id
                                  ? "border-primary bg-primary/5"
                                  : "border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              {field.value === theme.id && (
                                <CheckCircle className="absolute top-2 right-2 h-4 w-4 text-primary" />
                              )}
                              <div
                                className="w-8 h-8 rounded-lg mb-2"
                                style={{ backgroundColor: theme.primaryColor }}
                              />
                              <p className="text-xs font-semibold text-slate-700 truncate">{theme.name}</p>
                              <p
                                className="text-[10px] mt-0.5 truncate"
                                style={{ color: theme.primaryColor }}
                              >
                                {theme.primaryColor}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={createForm.isPending}
                className="w-full h-12 rounded-xl font-semibold text-base shadow-sm"
              >
                {createForm.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Create Form & Open Builder
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </AppLayout>
  );
}



