"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  useGetForm, useGetFormResponses,
  getGetFormQueryKey, getGetFormResponsesQueryKey,
} from "@/lib/mock-api";
import { AppLayout } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, Download, FileSpreadsheet, Loader2, Users,
  BarChart2, Edit2, CheckCircle2, Clock, ChevronLeft, ChevronRight
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function FormResponses({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const limit = 25;
  const [isExporting, setIsExporting] = useState(false);

  const { data: form, isLoading: formLoading } = useGetForm(params.id, {
    query: { enabled: !!params.id, queryKey: getGetFormQueryKey(params.id) },
  });

  const { data: responsesData, isLoading: responsesLoading } = useGetFormResponses(params.id, {
    query: {
      enabled: !!params.id,
      queryKey: getGetFormResponsesQueryKey(params.id),
    },
  });

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const res = await fetch(`/api/forms/${params.id}/responses/export`);
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      const blob = new Blob([data.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = data.filename || `responses-${params.id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported successfully");
    } catch {
      toast.error("Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  if (formLoading) {
    return (
      <AppLayout>
        <div className="min-h-screen bg-slate-50/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
            <Skeleton className="h-8 w-64 rounded-xl" />
            <Skeleton className="h-[500px] w-full rounded-2xl" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!form) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl font-bold text-slate-900">Form not found</p>
            <Button variant="link" onClick={() => router.push("/dashboard")} className="mt-2">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const sortedFields = [...(form.fields || [])].sort((a, b) => a.order - b.order);
  const responses = responsesData?.responses ?? [];
  const total = responsesData?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  const paginatedResponses = responses.slice((page - 1) * limit, page * limit);

  const completedCount = responses.filter((r) => r.isComplete).length;
  const completionRate = responses.length > 0 ? Math.round((completedCount / responses.length) * 100) : 0;

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
          {/* Back */}
          <Button
            variant="ghost"
            className="mb-6 -ml-2 text-slate-600 hover:text-slate-900"
            onClick={() => router.push("/dashboard")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Dashboard
          </Button>

          {/* Header */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">{form.title}</h1>
                <Badge
                  className={form.status === "PUBLISHED"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-xs"
                    : "bg-slate-100 text-slate-600 text-xs"}
                >
                  {form.status === "PUBLISHED" ? "Live" : "Draft"}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                {total} {total === 1 ? "response" : "responses"} · {completionRate}% completion rate
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs" asChild>
                <Link href={`/forms/${form.id}/edit`}>
                  <Edit2 className="h-3.5 w-3.5 mr-1.5" /> Edit Form
                </Link>
              </Button>
              <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs" asChild>
                <Link href={`/forms/${form.id}/analytics`}>
                  <BarChart2 className="h-3.5 w-3.5 mr-1.5" /> Analytics
                </Link>
              </Button>
              <Button
                size="sm"
                className="h-8 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={handleExport}
                disabled={isExporting || total === 0}
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                )}
                Export CSV
              </Button>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: "Total", value: total, icon: Users, color: "text-violet-600", bg: "bg-violet-50" },
              { label: "Complete", value: completedCount, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
              { label: "Completion Rate", value: `${completionRate}%`, icon: Clock, color: "text-blue-600", bg: "bg-blue-50" },
            ].map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`h-4.5 w-4.5 ${color}`} />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">{label}</p>
                  <p className="text-xl font-black text-slate-900">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            {responsesLoading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
              </div>
            ) : responses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <FileSpreadsheet className="h-8 w-8 text-slate-300" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">No responses yet</h3>
                <p className="text-slate-500 text-sm mb-6 max-w-sm">
                  Share your form to start collecting data.
                </p>
                {form.status === "PUBLISHED" ? (
                  <Button variant="outline" size="sm" className="rounded-lg" asChild>
                    <a href={`/f/${form.slug}`} target="_blank" rel="noopener noreferrer">
                      View Live Form
                    </a>
                  </Button>
                ) : (
                  <Button size="sm" className="rounded-lg" asChild>
                    <Link href={`/forms/${form.id}/edit`}>Publish Form</Link>
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/80 border-slate-100">
                        <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider w-[130px]">Date</TableHead>
                        <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider w-[180px]">Respondent</TableHead>
                        <TableHead className="text-xs font-bold text-slate-500 uppercase tracking-wider w-[90px]">Status</TableHead>
                        {sortedFields.map((field) => (
                          <TableHead
                            key={field.id}
                            className="text-xs font-bold text-slate-500 uppercase tracking-wider min-w-[140px] max-w-[240px]"
                            title={field.label}
                          >
                            <span className="truncate block">{field.label}</span>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedResponses.map((response) => (
                        <TableRow key={response.id} className="border-slate-100 hover:bg-slate-50/50 transition-colors">
                          <TableCell className="text-xs text-slate-500 whitespace-nowrap py-3.5">
                            {format(new Date(response.createdAt), "MMM d, yyyy")}
                            <span className="block text-slate-400">{format(new Date(response.createdAt), "HH:mm")}</span>
                          </TableCell>
                          <TableCell className="py-3.5">
                            <span className="text-sm text-slate-700 truncate block max-w-[180px]" title={response.respondentEmail || "Anonymous"}>
                              {response.respondentEmail || (
                                <span className="text-slate-400 italic text-xs">Anonymous</span>
                              )}
                            </span>
                          </TableCell>
                          <TableCell className="py-3.5">
                            <Badge
                              className={response.isComplete
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-semibold"
                                : "bg-amber-50 text-amber-700 border-amber-200 text-xs font-semibold"}
                            >
                              {response.isComplete ? "Complete" : "Partial"}
                            </Badge>
                          </TableCell>
                          {sortedFields.map((field) => {
                            const answer = response.answers?.find((a) => a.fieldId === field.id);
                            let display = "—";
                            if (answer?.value !== undefined && answer.value !== null) {
                              if (Array.isArray(answer.value)) display = answer.value.join(", ");
                              else if (typeof answer.value === "object") display = JSON.stringify(answer.value);
                              else display = String(answer.value);
                            }
                            return (
                              <TableCell
                                key={field.id}
                                className="text-sm text-slate-700 max-w-[240px] truncate py-3.5"
                                title={display}
                              >
                                {display}
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100 bg-slate-50/50">
                    <p className="text-sm text-slate-500">
                      Showing {(page - 1) * limit + 1}–{Math.min(total, page * limit)} of {total}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-lg"
                        disabled={page === 1}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="text-sm text-slate-600 font-medium px-2">
                        {page} / {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-lg"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}



