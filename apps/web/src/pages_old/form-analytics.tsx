"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  useGetForm, useLoadFormAnalytics,
  getGetFormQueryKey, getLoadFormAnalyticsQueryKey,
} from "@/lib/mock-api";
import { AppLayout } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Users, CheckCircle2, Clock, BarChart3, TrendingUp,
  Eye, FileSpreadsheet, Share2
} from "lucide-react";
import {
  BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from "recharts";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";

const StatCard = ({
  title, value, icon: Icon, color, bg, sub
}: {
  title: string; value: string; icon: any; color: string; bg: string; sub?: string;
}) => (
  <Card className="rounded-2xl border-slate-200/80 shadow-sm">
    <CardHeader className="pb-0 pt-5 px-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
      </div>
      <p className="text-3xl font-black text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </CardHeader>
    <CardContent className="pb-5 px-5" />
  </Card>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-slate-100 px-3 py-2">
        <p className="text-xs text-slate-500 mb-1">{label}</p>
        <p className="text-sm font-bold text-slate-900">{payload[0].value} responses</p>
      </div>
    );
  }
  return null;
};

export default function FormAnalytics({ params }: { params: { id: string } }) {
  const router = useRouter();

  const { data: form, isLoading: formLoading } = useGetForm(params.id, {
    query: { enabled: !!params.id, queryKey: getGetFormQueryKey(params.id) },
  });

  const { data: analytics, isLoading: analyticsLoading } = useLoadFormAnalytics(params.id, {
    query: { enabled: !!params.id, queryKey: getLoadFormAnalyticsQueryKey(params.id) },
  });

  if (formLoading || analyticsLoading) {
    return (
      <AppLayout>
        <div className="min-h-screen bg-slate-50/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
            <Skeleton className="h-8 w-64 rounded-xl" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
            <Skeleton className="h-[400px] w-full rounded-2xl" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!form || !analytics) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl font-bold text-slate-900">Analytics not available</p>
            <Button variant="link" onClick={() => router.push("/dashboard")} className="mt-2">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const chartData = analytics.responsesByDay.map((day) => ({
    ...day,
    formattedDate: format(parseISO(day.date), "MMM d"),
  }));

  const maxCount = Math.max(...chartData.map((d) => d.count), 1);

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}/f/${form.slug}`);
    toast.success("Link copied to clipboard!");
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
          {/* Header */}
          <Button
            variant="ghost"
            className="mb-6 -ml-2 text-slate-600 hover:text-slate-900"
            onClick={() => router.push("/dashboard")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Dashboard
          </Button>

          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">{form.title}</h1>
                <Badge
                  className={form.status === "PUBLISHED"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-xs"
                    : "bg-slate-100 text-slate-600 text-xs"}
                >
                  {form.status === "PUBLISHED" ? "Live" : "Draft"}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">Analytics & performance overview</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {form.status === "PUBLISHED" && (
                <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs" onClick={handleShare}>
                  <Share2 className="h-3.5 w-3.5 mr-1.5" /> Share Form
                </Button>
              )}
              <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs" asChild>
                <Link href={`/forms/${form.id}/edit`}>Edit Form</Link>
              </Button>
              <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs" asChild>
                <Link href={`/forms/${form.id}/responses`}>
                  <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5" /> Responses
                </Link>
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              title="Total Responses"
              value={String(analytics.totalResponses)}
              icon={Users}
              color="text-violet-600"
              bg="bg-violet-50"
            />
            <StatCard
              title="Completion Rate"
              value={`${Math.round(analytics.completionRate)}%`}
              icon={CheckCircle2}
              color="text-emerald-600"
              bg="bg-emerald-50"
              sub="of started forms completed"
            />
            <StatCard
              title="Avg Time"
              value={analytics.avgCompletionTimeMinutes ? `${analytics.avgCompletionTimeMinutes.toFixed(1)}m` : "—"}
              icon={Clock}
              color="text-blue-600"
              bg="bg-blue-50"
              sub="to complete"
            />
            <StatCard
              title="This Week"
              value={`+${analytics.responsesThisWeek}`}
              icon={TrendingUp}
              color="text-amber-600"
              bg="bg-amber-50"
              sub="responses in 7 days"
            />
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Bar chart */}
            <Card className="lg:col-span-2 rounded-2xl border-slate-200/80 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold text-slate-900">Response Volume</CardTitle>
                <CardDescription className="text-xs">Daily responses over the last 30 days</CardDescription>
              </CardHeader>
              <CardContent>
                {chartData.length > 0 ? (
                  <div className="h-[300px] min-h-[300px] min-w-0 w-full mt-2">
                    <ResponsiveContainer width="100%" height={300} minWidth={1} minHeight={300}>
                      <RechartsBarChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                          dataKey="formattedDate"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: "#94a3b8" }}
                          interval="preserveStartEnd"
                          dy={8}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: "#94a3b8" }}
                          allowDecimals={false}
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc", radius: 8 }} />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                          {chartData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={entry.count === maxCount ? "hsl(236 100% 50%)" : "#e2e8f0"}
                            />
                          ))}
                        </Bar>
                      </RechartsBarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center border-2 border-dashed border-slate-100 rounded-xl mt-2 text-center">
                    <BarChart3 className="h-8 w-8 text-slate-200 mb-2" />
                    <p className="text-sm font-medium text-slate-400">No data yet</p>
                    <p className="text-xs text-slate-300 mt-0.5">Responses will appear here once submitted</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Field insights */}
            <Card className="rounded-2xl border-slate-200/80 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold text-slate-900">Field Insights</CardTitle>
                <CardDescription className="text-xs">Top answers by question</CardDescription>
              </CardHeader>
              <CardContent className="px-0">
                <div className="max-h-[330px] overflow-y-auto px-5 space-y-5">
                  {analytics.fieldStats.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                      <Eye className="h-7 w-7 opacity-30 mx-auto mb-2" />
                      <p className="text-sm">No insights yet</p>
                    </div>
                  ) : (
                    analytics.fieldStats.map((stat, idx) => (
                      <div key={idx} className="space-y-2.5">
                        <h4 className="text-sm font-semibold text-slate-800 leading-tight">{stat.fieldLabel}</h4>

                        {stat.average !== null && stat.average !== undefined ? (
                          <div className="bg-primary/5 border border-primary/15 rounded-xl p-4 text-center">
                            <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Average</div>
                            <div className="text-3xl font-black text-primary">{stat.average.toFixed(1)}</div>
                          </div>
                        ) : stat.topAnswers && stat.topAnswers.length > 0 ? (
                          <div className="space-y-2">
                            {stat.topAnswers.slice(0, 4).map((ans, i) => {
                              const pct = stat.totalAnswers ? ((ans.count || 0) / stat.totalAnswers) * 100 : 0;
                              return (
                                <div key={i} className="space-y-1">
                                  <div className="flex justify-between items-center text-xs">
                                    <span className="truncate pr-3 text-slate-700 font-medium" title={ans.value}>
                                      {ans.value || "—"}
                                    </span>
                                    <span className="text-slate-400 shrink-0">{Math.round(pct)}%</span>
                                  </div>
                                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-primary rounded-full transition-all"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 bg-slate-50 p-3 rounded-xl text-center border border-dashed border-slate-200">
                            Mixed / text answers
                          </p>
                        )}

                        {idx < analytics.fieldStats.length - 1 && (
                          <div className="h-px bg-slate-100 mt-4" />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}



