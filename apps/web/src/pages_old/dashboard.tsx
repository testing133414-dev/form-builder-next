"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import {
  type DashboardStats,
  useGetDashboardStats,
  useListForms,
  useDeleteForm,
  useCloneForm,
  getListFormsQueryKey,
  getGetDashboardStatsQueryKey
} from "@/lib/mock-api";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Plus, MoreVertical, FileEdit, Copy, Trash2, Eye,
  BarChart2, ExternalLink, Loader2, FileText, TrendingUp,
  Users, CheckCircle2, Share2, Link as LinkIcon, Clock
} from "lucide-react";

import { AppLayout } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ShareQRModal } from "@/components/share-qr-modal";

const STAT_CARDS = [
  {
    key: "totalForms" as keyof DashboardStats,
    label: "Total Forms",
    icon: FileText,
    color: "text-violet-600",
    bg: "bg-violet-50",
    fmt: (v: number) => v,
  },
  {
    key: "totalResponses" as keyof DashboardStats,
    label: "Total Responses",
    icon: Users,
    color: "text-blue-600",
    bg: "bg-blue-50",
    fmt: (v: number) => v.toLocaleString(),
  },
  {
    key: "responsesThisWeek" as keyof DashboardStats,
    label: "This Week",
    icon: TrendingUp,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    fmt: (v: number) => `+${v}`,
  },
  {
    key: "completionRate" as keyof DashboardStats,
    label: "Avg Completion",
    icon: CheckCircle2,
    color: "text-amber-600",
    bg: "bg-amber-50",
    fmt: (v: number) => `${Math.round(v || 0)}%`,
  },
];

function StatusBadge({ status }: { status: string }) {
  if (status === "PUBLISHED")
    return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 font-semibold text-xs">Published</Badge>;
  if (status === "DRAFT")
    return <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-transparent font-semibold text-xs">Draft</Badge>;
  return <Badge variant="outline" className="text-xs">Archived</Badge>;
}

export default function Dashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cloningId, setCloningId] = useState<string | null>(null);

  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({
    query: { enabled: isAuthenticated, queryKey: getGetDashboardStatsQueryKey() },
  });

  const { data: formsData, isLoading: formsLoading } = useListForms(
    { limit: 50 },
    { query: { enabled: isAuthenticated, queryKey: getListFormsQueryKey({ limit: 50 }) } }
  );

  const deleteForm = useDeleteForm({
    mutation: {
      onMutate: ({ id }) => setDeletingId(id),
      onSuccess: () => {
        toast.success("Form deleted");
        queryClient.invalidateQueries({ queryKey: getListFormsQueryKey({ limit: 50 }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      },
      onError: () => toast.error("Failed to delete form"),
      onSettled: () => setDeletingId(null),
    },
  });

  const cloneForm = useCloneForm({
    mutation: {
      onMutate: ({ id }) => setCloningId(id),
      onSuccess: () => {
        toast.success("Form cloned");
        queryClient.invalidateQueries({ queryKey: getListFormsQueryKey({ limit: 50 }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      },
      onError: () => toast.error("Failed to clone form"),
      onSettled: () => setCloningId(null),
    },
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push("/login");
  }, [authLoading, isAuthenticated, router]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleDelete = (id: string) => {
    if (confirm("Delete this form? This cannot be undone.")) {
      deleteForm.mutate({ id });
    }
  };

  const handleShare = (slug: string) => {
    const url = `${window.location.origin}/f/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard!");
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
          {/* Page header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900">
                Good to see you, {user?.firstName || "Creator"} 👋
              </h1>
              <p className="text-slate-500 text-sm mt-1">Manage your forms and track responses.</p>
            </div>
            <Button
              onClick={() => router.push("/forms/new")}
              className="h-10 px-5 rounded-xl font-semibold shadow-sm shrink-0"
            >
              <Plus className="mr-2 h-4 w-4" /> New Form
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {statsLoading
              ? [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
              : STAT_CARDS.map(({ key, label, icon: Icon, color, bg, fmt }) => (
                <Card key={key} className="rounded-2xl border-slate-200/80 shadow-sm">
                  <CardHeader className="pb-0 pt-5 px-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-medium text-slate-500">{label}</p>
                      <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                        <Icon className={`h-4 w-4 ${color}`} />
                      </div>
                    </div>
                    <p className="text-3xl font-black text-slate-900">
                      {fmt(stats?.[key] ?? 0)}
                    </p>
                  </CardHeader>
                  <CardContent className="pb-5 px-5" />
                </Card>
              ))}
          </div>

          {/* Forms list */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Your Forms</h2>
              <span className="text-sm text-slate-500">{formsData?.forms?.length ?? 0} forms</span>
            </div>

            {formsLoading ? (
              <div className="grid gap-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
              </div>
            ) : formsData?.forms?.length === 0 ? (
              <Card className="rounded-2xl border-dashed border-2 border-slate-200 shadow-none">
                <CardContent className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                    <FileText className="h-8 w-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">No forms yet</h3>
                  <p className="text-slate-500 text-sm mb-6 max-w-xs">
                    Create your first form and start collecting responses in minutes.
                  </p>
                  <Button onClick={() => router.push("/forms/new")} className="rounded-xl">
                    <Plus className="mr-2 h-4 w-4" /> Create your first form
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3">
                {formsData?.forms?.map((form) => (
                  <Card
                    key={form.id}
                    className="rounded-2xl border-slate-200/80 shadow-sm hover:shadow-md transition-all bg-white group"
                  >
                    <div className="flex items-center gap-4 p-5">
                      {/* Color accent */}
                      <div
                        className="w-1.5 h-12 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            form.status === "PUBLISHED"
                              ? "#10b981"
                              : form.status === "ARCHIVED"
                              ? "#94a3b8"
                              : "#e2e8f0",
                        }}
                      />

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Link
                            href={`/forms/${form.id}/edit`}
                            className="font-bold text-base text-slate-900 hover:text-primary transition-colors truncate"
                          >
                            {form.title}
                          </Link>
                          <StatusBadge status={form.status} />
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {format(new Date(form.updatedAt), "MMM d, yyyy")}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {form.responseCount ?? 0} responses
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          className="hidden md:flex h-8 rounded-lg text-xs font-medium"
                          asChild
                        >
                          <Link href={`/forms/${form.id}/responses`}>
                            <Eye className="h-3.5 w-3.5 mr-1" /> Responses
                          </Link>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="hidden lg:flex h-8 rounded-lg text-xs font-medium"
                          asChild
                        >
                          <Link href={`/forms/${form.id}/analytics`}>
                            <BarChart2 className="h-3.5 w-3.5 mr-1" /> Analytics
                          </Link>
                        </Button>
                        {form.status === "PUBLISHED" && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="hidden md:flex h-8 rounded-lg text-xs font-medium text-primary border-primary/30 hover:bg-primary/5"
                              onClick={() => handleShare(form.slug)}
                            >
                              <Share2 className="h-3.5 w-3.5 mr-1" /> Copy Link
                            </Button>
                            <ShareQRModal slug={form.slug} formTitle={form.title} />
                          </>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
                              {deletingId === form.id || cloningId === form.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <MoreVertical className="h-4 w-4" />
                              )}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 rounded-xl">
                            <DropdownMenuItem asChild>
                              <Link href={`/forms/${form.id}/edit`} className="flex cursor-pointer">
                                <FileEdit className="mr-2 h-4 w-4" /> Edit
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/forms/${form.id}/responses`} className="flex cursor-pointer">
                                <Eye className="mr-2 h-4 w-4" /> View Responses
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/forms/${form.id}/analytics`} className="flex cursor-pointer">
                                <BarChart2 className="mr-2 h-4 w-4" /> Analytics
                              </Link>
                            </DropdownMenuItem>
                            {form.status === "PUBLISHED" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => handleShare(form.slug)}
                                  className="cursor-pointer"
                                >
                                  <LinkIcon className="mr-2 h-4 w-4" /> Copy Link
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <a
                                    href={`/f/${form.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex cursor-pointer"
                                  >
                                    <ExternalLink className="mr-2 h-4 w-4" /> View Live
                                  </a>
                                </DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => cloneForm.mutate({ id: form.id })}
                              className="cursor-pointer"
                            >
                              <Copy className="mr-2 h-4 w-4" /> Clone
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDelete(form.id)}
                              className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}



