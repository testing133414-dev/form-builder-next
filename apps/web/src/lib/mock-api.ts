import { useMutation, useQuery, type UseMutationOptions } from "@tanstack/react-query";

export type FieldType = "SHORT_TEXT" | "LONG_TEXT" | "EMAIL" | "NUMBER" | "SINGLE_SELECT" | "MULTI_SELECT" | "DROPDOWN" | "CHECKBOX" | "RATING" | "DATE" | "PHONE" | "URL";
type FormStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type QueryOptions = { query?: { enabled?: boolean; queryKey?: unknown[] } };
type ApiRecord = Record<string, unknown>;
type MutationConfig<TVars, TData = unknown> = {
  mutation?: Omit<UseMutationOptions<TData, Error, TVars>, "mutationFn">;
};

export type Theme = ApiRecord & {
  id: string;
  name: string;
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily?: string | null;
};

export type Field = ApiRecord & {
  id: string;
  type: FieldType;
  label: string;
  order: number;
  isRequired?: boolean;
  placeholder?: string | null;
  helpText?: string | null;
  config?: ApiRecord | null;
};

export type Form = ApiRecord & {
  id: string;
  slug: string;
  title: string;
  status: FormStatus;
  visibility?: "PUBLIC" | "UNLISTED";
  description?: string | null;
  themeId?: string | null;
  updatedAt: string | Date;
  responseCount?: number;
  theme?: Theme | null;
  fields?: Field[];
  showProgressBar?: boolean;
  confirmationMessage?: string | null;
  redirectUrl?: string | null;
};

export type DashboardStats = {
  totalForms: number;
  totalResponses: number;
  publishedForms: number;
  draftForms: number;
  completionRate: number;
  responsesThisWeek: number;
};

export type FormsResult = { forms: Form[]; total: number; page: number; limit: number };
export type PublicFormsResult = { forms: Form[]; total: number; page: number; limit: number };
export type FormAnalytics = {
  totalResponses: number;
  completionRate: number;
  avgCompletionTimeMinutes: number | null;
  responsesThisWeek: number;
  responsesByDay: { date: string; count: number }[];
  fieldStats: {
    fieldId: string;
    fieldLabel: string;
    fieldType: FieldType;
    totalAnswers: number;
    topAnswers: { value: string; count: number }[];
    average: number | null;
  }[];
};
export type FormResponse = ApiRecord & {
  id: string;
  formId: string;
  respondentEmail?: string | null;
  isComplete?: boolean | null;
  createdAt: string | Date;
  answers: (ApiRecord & { fieldId: string; value: unknown })[];
};
export type FormResponsesResult = { responses: FormResponse[]; total: number; page: number; limit: number };
export type MutationIdVars = { id: string };
type CreateFormVars = { data: ApiRecord };
type UpdateFormVars = { id: string; data: ApiRecord };
type PublishFormVars = { id: string; data?: ApiRecord };
type CreateFieldVars = { formId: string; data: ApiRecord };
type UpdateFieldVars = { id: string; data: ApiRecord };
type ReorderFieldsVars = { formId: string; data: { fieldIds: string[] } };
type SubmitResponseVars = { formId: string; data: { answers: Record<string, unknown>; respondentEmail?: string } };
type SubmitResponseResult = { success: boolean; responseId: string; confirmationMessage?: string | null; redirectUrl?: string | null };

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const isPlaywrightDemo = process.env.NEXT_PUBLIC_PLAYWRIGHT?.trim() === "1";

const demoTheme: Theme = {
  id: "theme-defcon",
  name: "DEF CON",
  primaryColor: "#10b981",
  backgroundColor: "#07140f",
  textColor: "#f8fafc",
  fontFamily: "Inter",
};

const hackathonFields: Field[] = [
  {
    id: "field-team-name",
    type: "SHORT_TEXT",
    label: "Team Name",
    placeholder: "e.g. Code Wizards",
    isRequired: true,
    order: 0,
    config: {},
  },
  {
    id: "field-email",
    type: "EMAIL",
    label: "Team Lead Email",
    placeholder: "lead@example.com",
    isRequired: true,
    order: 1,
    config: {},
  },
];

let demoForms: Form[] = [
  {
    id: "form-playwright-demo",
    slug: "playwright-demo-form",
    title: "Playwright Demo Form",
    description: "A stable demo form used by the local end-to-end suite.",
    status: "DRAFT",
    visibility: "PUBLIC",
    updatedAt: new Date().toISOString(),
    responseCount: 0,
    themeId: demoTheme.id,
    theme: demoTheme,
    fields: [],
    showProgressBar: true,
    confirmationMessage: "Thanks for your response.",
  },
  {
    id: "form-hackathon",
    slug: "hackathon-team-registration-2025",
    title: "Hackathon Team Registration 2025",
    description: "Register your team for the annual hackathon! We need some details to get you set up.",
    status: "PUBLISHED",
    visibility: "PUBLIC",
    updatedAt: new Date().toISOString(),
    responseCount: 80,
    themeId: demoTheme.id,
    theme: demoTheme,
    fields: hackathonFields,
    showProgressBar: true,
    confirmationMessage: "Thanks, your team is registered.",
  },
  {
    id: "form-ghibli",
    slug: "which-studio-ghibli-film-are-you",
    title: "Which Studio Ghibli Film Are You?",
    description: "Discover which Miyazaki masterpiece matches your personality.",
    status: "PUBLISHED",
    visibility: "PUBLIC",
    updatedAt: new Date().toISOString(),
    responseCount: 150,
    theme: { ...demoTheme, id: "theme-ghibli", name: "Studio Ghibli", primaryColor: "#22c55e", backgroundColor: "#f7fee7", textColor: "#14532d" },
    fields: [
      { id: "field-name", type: "SHORT_TEXT", label: "What's your name?", placeholder: "Your name...", isRequired: true, order: 0, config: {} },
    ],
    showProgressBar: true,
    confirmationMessage: "Your result is on its way.",
  },
];

async function demoFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const method = options?.method || "GET";
  const body = options?.body ? JSON.parse(String(options.body)) as ApiRecord : {};
  const path = endpoint.split("?")[0];
  const query = new URLSearchParams(endpoint.split("?")[1] || "");

  if (method === "GET" && path === "/themes") {
    return [demoTheme] as T;
  }

  if (method === "GET" && path === "/forms/stats") {
    return {
      totalForms: demoForms.length,
      totalResponses: demoForms.reduce((sum, form) => sum + (form.responseCount || 0), 0),
      publishedForms: demoForms.filter((form) => form.status === "PUBLISHED").length,
      draftForms: demoForms.filter((form) => form.status === "DRAFT").length,
      completionRate: 95,
      responsesThisWeek: 24,
    } as T;
  }

  if (method === "GET" && path === "/forms") {
    return { forms: demoForms, total: demoForms.length, page: 1, limit: 50 } as T;
  }

  if (method === "POST" && path === "/forms") {
    const id = `form-${Date.now()}`;
    const title = String(body.title || "Untitled form");
    const form: Form = {
      id,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || id,
      title,
      description: typeof body.description === "string" ? body.description : "",
      status: "DRAFT",
      visibility: "PUBLIC",
      updatedAt: new Date().toISOString(),
      responseCount: 0,
      theme: demoTheme,
      themeId: demoTheme.id,
      fields: [],
      showProgressBar: true,
      confirmationMessage: "Thanks for your response.",
    };
    demoForms = [form, ...demoForms];
    return form as T;
  }

  const formIdMatch = path.match(/^\/forms\/([^/]+)$/);
  if (method === "GET" && formIdMatch) {
    const form = demoForms.find((item) => item.id === formIdMatch[1]);
    if (!form) throw new Error("Form not found");
    return form as T;
  }

  if (method === "GET" && path === "/public/explore") {
    const search = query.get("search")?.toLowerCase() || "";
    const forms = demoForms.filter((form) =>
      form.status === "PUBLISHED" &&
      form.visibility === "PUBLIC" &&
      (!search || form.title.toLowerCase().includes(search))
    );
    return { forms, total: forms.length, page: 1, limit: 12 } as T;
  }

  const publicFormMatch = path.match(/^\/public\/forms\/([^/]+)$/);
  if (method === "GET" && publicFormMatch) {
    const form = demoForms.find((item) => item.slug === publicFormMatch[1]);
    if (!form) throw new Error("Form not found");
    return form as T;
  }

  const submitMatch = path.match(/^\/public\/forms\/([^/]+)\/submit$/);
  if (method === "POST" && submitMatch) {
    const form = demoForms.find((item) => item.id === submitMatch[1]);
    if (form) form.responseCount = (form.responseCount || 0) + 1;
    return {
      success: true,
      responseId: `response-${Date.now()}`,
      confirmationMessage: form?.confirmationMessage || "Thank you for your response.",
      redirectUrl: null,
    } as T;
  }

  const analyticsMatch = path.match(/^\/forms\/([^/]+)\/analytics$/);
  if (method === "GET" && analyticsMatch) {
    return {
      totalResponses: 80,
      completionRate: 95,
      avgCompletionTimeMinutes: 2.4,
      responsesThisWeek: 11,
      responsesByDay: [
        { date: "2026-05-20", count: 5 },
        { date: "2026-05-21", count: 8 },
        { date: "2026-05-22", count: 4 },
      ],
      fieldStats: [
        {
          fieldId: "field-team-name",
          fieldLabel: "Team Name",
          fieldType: "SHORT_TEXT",
          totalAnswers: 80,
          topAnswers: [{ value: "Code Wizards", count: 8 }],
          average: null,
        },
      ],
    } as T;
  }

  const responsesMatch = path.match(/^\/forms\/([^/]+)\/responses$/);
  if (method === "GET" && responsesMatch) {
    return { responses: [], total: 0, page: 1, limit: 20 } as T;
  }

  return null as T;
}

async function fetcher<T = unknown>(endpoint: string, options?: RequestInit): Promise<T> {
  if (isPlaywrightDemo) {
    return demoFetch<T>(endpoint, options);
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return null as T;
  return res.json();
}

export const getGetFormQueryKey = (id?: string) => ["form", id];
export const getLoadFormAnalyticsQueryKey = (id?: string) => ["analytics", id];
export const getListFormsQueryKey = (params?: unknown) => ["forms", params];
export const getGetDashboardStatsQueryKey = () => ["stats"];
export const getFetchPublicFormQueryKey = (slug?: string) => ["public-form", slug];
export const getExplorePublicFormsQueryKey = (params?: unknown) => ["explore", params];
export const getGetFormResponsesQueryKey = (id?: string) => ["responses", id];

export function useListThemes() {
  return useQuery({ queryKey: ["themes"], queryFn: () => fetcher<Theme[]>("/themes") });
}
export function useGetForm(id?: string, options?: QueryOptions) {
  return useQuery<Form>({
    queryKey: options?.query?.queryKey ?? getGetFormQueryKey(id),
    enabled: options?.query?.enabled ?? Boolean(id),
    queryFn: () => fetcher<Form>(`/forms/${id}`),
  });
}
export function useFetchPublicForm(slug?: string, options?: QueryOptions) {
  const password =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("password") : null;
  const passwordQuery = password ? `?password=${encodeURIComponent(password)}` : "";
  return useQuery<Form>({
    queryKey: options?.query?.queryKey ?? getFetchPublicFormQueryKey(`${slug}:${password ?? ""}`),
    enabled: options?.query?.enabled ?? Boolean(slug),
    queryFn: () => fetcher<Form>(`/public/forms/${slug}${passwordQuery}`),
  });
}
export const useGetPublicForm = useFetchPublicForm;
export function useExplorePublicForms(params: Record<string, string | number | undefined> = {}, options?: QueryOptions) {
  return useQuery<PublicFormsResult>({
    queryKey: options?.query?.queryKey ?? getExplorePublicFormsQueryKey(params),
    enabled: options?.query?.enabled ?? true,
    queryFn: () => fetcher<PublicFormsResult>(`/public/explore?page=${params.page||1}&limit=${params.limit||12}&search=${params.search||""}`),
  });
}
export function useListPublicForms(params: Record<string, string | number | undefined>, options?: QueryOptions) { return useExplorePublicForms(params, options); }
export function useListForms(params: Record<string, string | number | undefined> = {}, options?: QueryOptions) {
  return useQuery<FormsResult>({
    queryKey: options?.query?.queryKey ?? getListFormsQueryKey(params),
    enabled: options?.query?.enabled ?? true,
    queryFn: () => fetcher<FormsResult>(`/forms?page=${params.page||1}&limit=${params.limit||50}`),
  });
}
export function useGetDashboardStats(options?: QueryOptions) {
  return useQuery<DashboardStats>({
    queryKey: options?.query?.queryKey ?? getGetDashboardStatsQueryKey(),
    enabled: options?.query?.enabled ?? true,
    queryFn: () => fetcher<DashboardStats>(`/forms/stats`),
  });
}
export function useLoadFormAnalytics(id?: string, options?: QueryOptions) {
  return useQuery<FormAnalytics>({
    queryKey: options?.query?.queryKey ?? getLoadFormAnalyticsQueryKey(id),
    enabled: options?.query?.enabled ?? Boolean(id),
    queryFn: () => fetcher<FormAnalytics>(`/forms/${id}/analytics`),
  });
}
export function useGetFormResponses(id?: string, options?: QueryOptions) {
  return useQuery<FormResponsesResult>({
    queryKey: options?.query?.queryKey ?? getGetFormResponsesQueryKey(id),
    enabled: options?.query?.enabled ?? Boolean(id),
    queryFn: () => fetcher<FormResponsesResult>(`/forms/${id}/responses`),
  });
}
export function useCreateForm(options?: MutationConfig<CreateFormVars, Form>) {
  return useMutation({ mutationFn: ({ data }: CreateFormVars) => fetcher<Form>("/forms", { method: "POST", body: JSON.stringify(data) }), ...options?.mutation });
}
export function useUpdateForm(options?: MutationConfig<UpdateFormVars, Form>) {
  return useMutation({ mutationFn: ({ id, data }: UpdateFormVars) => fetcher<Form>(`/forms/${id}`, { method: "PATCH", body: JSON.stringify(data) }), ...options?.mutation });
}
export function usePublishForm(options?: MutationConfig<PublishFormVars, Form>) {
  return useMutation({ mutationFn: ({ id, data }: PublishFormVars) => fetcher<Form>(`/forms/${id}/publish`, { method: "POST", body: JSON.stringify(data||{}) }), ...options?.mutation });
}
export function useUnpublishForm(options?: MutationConfig<MutationIdVars, Form>) {
  return useMutation({ mutationFn: ({ id }: MutationIdVars) => fetcher<Form>(`/forms/${id}/unpublish`, { method: "POST" }), ...options?.mutation });
}
export function useDeleteForm(options?: MutationConfig<MutationIdVars, MutationIdVars>) {
  return useMutation({ mutationFn: ({ id }: MutationIdVars) => fetcher<null>(`/forms/${id}`, { method: "DELETE" }).then(()=>({id})), ...options?.mutation });
}
export function useCloneForm(options?: MutationConfig<MutationIdVars, Form>) {
  return useMutation({ mutationFn: ({ id }: MutationIdVars) => fetcher<Form>(`/forms/${id}/clone`, { method: "POST" }), ...options?.mutation });
}
export function useCreateField(options?: MutationConfig<CreateFieldVars, Field>) {
  return useMutation({ mutationFn: ({ formId, data }: CreateFieldVars) => fetcher<Field>(`/forms/${formId}/fields`, { method: "POST", body: JSON.stringify(data) }), ...options?.mutation });
}
export function useUpdateField(options?: MutationConfig<UpdateFieldVars, Field>) {
  return useMutation({ mutationFn: ({ id, data }: UpdateFieldVars) => fetcher<Field>(`/fields/${id}`, { method: "PATCH", body: JSON.stringify(data) }), ...options?.mutation });
}
export function useDeleteField(options?: MutationConfig<MutationIdVars, MutationIdVars>) {
  return useMutation({ mutationFn: ({ id }: MutationIdVars) => fetcher<null>(`/fields/${id}`, { method: "DELETE" }).then(()=>({id})), ...options?.mutation });
}
export function useReorderFields(options?: MutationConfig<ReorderFieldsVars, Field[]>) {
  return useMutation({ mutationFn: ({ formId, data }: ReorderFieldsVars) => fetcher<Field[]>(`/forms/${formId}/fields/reorder`, { method: "POST", body: JSON.stringify(data) }), ...options?.mutation });
}
export function useSubmitResponse(options?: MutationConfig<SubmitResponseVars, SubmitResponseResult>) {
  return useMutation<SubmitResponseResult, Error, SubmitResponseVars>({
    mutationFn: ({ formId, data }: SubmitResponseVars) =>
      fetcher<SubmitResponseResult>(`/public/forms/${formId}/submit`, { method: "POST", body: JSON.stringify(data) }),
    ...options?.mutation,
  });
}
export const useListResponses = useGetFormResponses;
