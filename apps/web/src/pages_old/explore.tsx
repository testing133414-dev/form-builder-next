"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useExplorePublicForms, getExplorePublicFormsQueryKey } from "@/lib/mock-api";
import { AppLayout } from "@/components/layout/app-layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, FileText, ArrowRight, Users } from "lucide-react";

const ACCENT_COLORS = [
  "from-violet-500 to-purple-600",
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-amber-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-sky-600",
];

export default function Explore() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading } = useExplorePublicForms(
    { page, limit: 12, search: debouncedSearch },
    {
      query: {
        queryKey: getExplorePublicFormsQueryKey({ page, limit: 12, search: debouncedSearch }),
      },
    }
  );

  const totalPages = data ? Math.ceil(data.total / data.limit) : 0;

  return (
    <AppLayout>
      <div className="min-h-screen bg-slate-50/40">
        {/* Header */}
        <div className="border-b bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">Explore Forms</h1>
                <p className="text-slate-500 mt-1 text-sm">
                  Discover forms published by the community — fill one or get inspired.
                </p>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  type="search"
                  placeholder="Search forms..."
                  className="pl-9 rounded-xl h-10 bg-slate-50 border-slate-200 focus-visible:bg-white"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-52 w-full rounded-2xl" />
              ))}
            </div>
          ) : data?.forms.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">No forms found</h3>
              <p className="text-slate-500 text-sm max-w-xs">
                {search ? `No results for "${search}". Try a different search.` : "No public forms have been published yet."}
              </p>
              {search && (
                <Button variant="link" onClick={() => setSearch("")} className="mt-3 text-primary">
                  Clear search
                </Button>
              )}
            </div>
          ) : (
            <>
              {data?.total && (
                <p className="text-sm text-slate-500 mb-5">
                  {data.total} {data.total === 1 ? "form" : "forms"} found
                  {debouncedSearch && ` for "${debouncedSearch}"`}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {data?.forms.map((form, idx) => {
                  const accent = ACCENT_COLORS[idx % ACCENT_COLORS.length];
                  return (
                    <Link key={form.id} href={`/f/${form.slug}`}>
                      <div className="group relative rounded-2xl border border-slate-200/80 bg-white shadow-sm hover:shadow-lg hover:border-slate-300 transition-all duration-200 overflow-hidden cursor-pointer h-full flex flex-col">
                        {/* Gradient strip */}
                        <div className={`h-1.5 w-full bg-gradient-to-r ${accent}`} />

                        <div className="p-5 flex-1 flex flex-col">
                          <div className="flex-1">
                            <h3 className="font-bold text-slate-900 text-base line-clamp-2 group-hover:text-primary transition-colors mb-2 leading-snug">
                              {form.title}
                            </h3>
                            <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">
                              {form.description || "A form created with FormCraft."}
                            </p>
                          </div>

                          <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-100">
                            <div className="flex items-center gap-3">
                              {form.theme?.name && (
                                <Badge variant="secondary" className="text-xs font-medium bg-slate-100 text-slate-600 border-transparent">
                                  {form.theme.name}
                                </Badge>
                              )}
                              <span className="flex items-center gap-1 text-xs text-slate-400">
                                <Users className="h-3 w-3" />
                                {form.responseCount ?? 0}
                              </span>
                            </div>
                            <span className="flex items-center gap-1 text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 duration-200">
                              Fill form <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-3 mt-10">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-slate-500 font-medium">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}



