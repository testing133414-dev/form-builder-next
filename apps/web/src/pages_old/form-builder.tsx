"use client";
import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  useGetForm, useUpdateForm, usePublishForm, useUnpublishForm,
  useCreateField, useUpdateField, useDeleteField, useReorderFields,
  useListThemes, getGetFormQueryKey, FieldType
} from "@/lib/mock-api";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  ArrowLeft, Plus, Globe, ExternalLink, CheckCircle2, Loader2,
  GripVertical, Trash2, Type, AlignLeft, Hash, AtSign,
  ListOrdered, CheckSquare, List, Star, Calendar, ChevronDown,
  Phone, Link as LinkIcon, Settings2, Palette, LayoutTemplate, Eye
} from "lucide-react";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates,
  verticalListSortingStrategy, useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const FIELD_TYPES = [
  { type: "SHORT_TEXT", label: "Short Text", icon: Type, description: "One-line text answer", color: "text-violet-600", bg: "bg-violet-50" },
  { type: "LONG_TEXT", label: "Long Text", icon: AlignLeft, description: "Multi-line paragraph", color: "text-blue-600", bg: "bg-blue-50" },
  { type: "EMAIL", label: "Email", icon: AtSign, description: "Validated email address", color: "text-emerald-600", bg: "bg-emerald-50" },
  { type: "NUMBER", label: "Number", icon: Hash, description: "Numeric input", color: "text-amber-600", bg: "bg-amber-50" },
  { type: "SINGLE_SELECT", label: "Single Select", icon: ListOrdered, description: "Pick one option", color: "text-rose-600", bg: "bg-rose-50" },
  { type: "MULTI_SELECT", label: "Multi Select", icon: CheckSquare, description: "Pick multiple options", color: "text-pink-600", bg: "bg-pink-50" },
  { type: "DROPDOWN", label: "Dropdown", icon: ChevronDown, description: "Select from dropdown", color: "text-indigo-600", bg: "bg-indigo-50" },
  { type: "CHECKBOX", label: "Checkbox", icon: CheckSquare, description: "Multiple checkboxes", color: "text-cyan-600", bg: "bg-cyan-50" },
  { type: "RATING", label: "Rating", icon: Star, description: "Numeric rating scale", color: "text-orange-600", bg: "bg-orange-50" },
  { type: "DATE", label: "Date", icon: Calendar, description: "Date picker", color: "text-teal-600", bg: "bg-teal-50" },
  { type: "PHONE", label: "Phone", icon: Phone, description: "Phone number", color: "text-sky-600", bg: "bg-sky-50" },
  { type: "URL", label: "URL", icon: LinkIcon, description: "Website URL", color: "text-fuchsia-600", bg: "bg-fuchsia-50" },
];

function getFieldIcon(type: string) {
  return FIELD_TYPES.find((t) => t.type === type)?.icon || Type;
}

function getFieldMeta(type: string) {
  return FIELD_TYPES.find((t) => t.type === type);
}

function SortableFieldCard({
  field,
  isActive,
  onClick,
  onDelete,
}: {
  field: any;
  isActive: boolean;
  onClick: () => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: field.id });
  const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 50 : 0 };
  const meta = getFieldMeta(field.type);
  const Icon = meta?.icon || Type;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all cursor-pointer select-none
        ${isActive ? "border-primary bg-primary/5 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"}
        ${isDragging ? "shadow-xl border-primary/60 rotate-1 opacity-90" : ""}`}
      onClick={onClick}
    >
      <button
        {...attributes}
        {...listeners}
        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0 transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className={`w-8 h-8 rounded-lg ${meta?.bg || "bg-slate-100"} flex items-center justify-center shrink-0`}>
        <Icon className={`h-4 w-4 ${meta?.color || "text-slate-500"}`} />
      </div>

      <div className="flex-1 min-w-0">
        <p className={`font-semibold text-sm truncate ${isActive ? "text-primary" : "text-slate-800"}`}>
          {field.label}
        </p>
        <p className="text-[11px] text-slate-400 truncate">
          {field.type.replace(/_/g, " ")}
          {field.isRequired && <span className="text-red-400 ml-1">· required</span>}
        </p>
      </div>

      <button
        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500 transition-all shrink-0"
        onClick={(e) => { e.stopPropagation(); onDelete(field.id); }}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function FieldPreview({ field }: { field: any }) {
  const meta = getFieldMeta(field.type);
  const Icon = meta?.icon || Type;

  const previewInput = () => {
    switch (field.type) {
      case "SHORT_TEXT":
      case "EMAIL":
        return (
          <div className="border-b-2 border-slate-200 py-3 text-sm text-slate-400">
            {field.placeholder || "Your answer here…"}
          </div>
        );
      case "LONG_TEXT":
        return (
          <div className="border-2 border-slate-200 rounded-xl p-3 min-h-[80px] text-sm text-slate-400">
            {field.placeholder || "Type your answer…"}
          </div>
        );
      case "NUMBER":
        return (
          <div className="border-b-2 border-slate-200 py-3 text-sm text-slate-400">0</div>
        );
      case "SINGLE_SELECT":
      case "MULTI_SELECT":
      case "DROPDOWN":
      case "CHECKBOX": {
        const options = (field.config as any)?.options || ["Option 1", "Option 2"];
        return (
          <div className="space-y-2">
            {options.slice(0, 4).map((opt: string, i: number) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl border-2 border-slate-200 text-sm text-slate-600">
                <div className="w-5 h-5 rounded border-2 border-slate-300 shrink-0" />
                {opt}
              </div>
            ))}
          </div>
        );
      }
      case "RATING": {
        const max = (field.config as any)?.max || 5;
        return (
          <div className="flex gap-2">
            {Array.from({ length: Math.min(max, 10) }, (_, i) => (
              <div key={i} className="w-10 h-10 rounded-xl border-2 border-slate-200 flex items-center justify-center text-sm font-semibold text-slate-400">
                {i + 1}
              </div>
            ))}
          </div>
        );
      }
      case "DATE":
        return (
          <div className="border-2 border-slate-200 rounded-xl p-3 text-sm text-slate-400 flex items-center gap-2">
            <Calendar className="h-4 w-4" /> Pick a date
          </div>
        );
      case "PHONE":
        return (
          <div className="border-b-2 border-slate-200 py-3 text-sm text-slate-400 flex items-center gap-2">
            <Phone className="h-4 w-4" /> {field.placeholder || "+1 (555) 000-0000"}
          </div>
        );
      case "URL":
        return (
          <div className="border-b-2 border-slate-200 py-3 text-sm text-slate-400 flex items-center gap-2">
            <LinkIcon className="h-4 w-4" /> {field.placeholder || "https://example.com"}
          </div>
        );
      default:
        return <div className="text-sm text-slate-400">Preview not available</div>;
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-8 max-w-xl mx-auto">
      <div className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg ${meta?.bg} mb-4`}>
        <Icon className={`h-3.5 w-3.5 ${meta?.color}`} />
        <span className={`text-xs font-semibold ${meta?.color}`}>{field.type.replace(/_/g, " ")}</span>
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-1 leading-snug">
        {field.label}
        {field.isRequired && <span className="text-red-500 ml-1">*</span>}
      </h3>
      {field.helpText && (
        <p className="text-sm text-slate-500 mb-4">{field.helpText}</p>
      )}
      <div className="mt-4">{previewInput()}</div>
    </div>
  );
}

import { ShareQRModal } from "@/components/share-qr-modal";

export default function FormBuilder({ params }: { params: { id: string } }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"field" | "settings">("field");
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const { data: form, isLoading } = useGetForm(params.id, {
    query: { enabled: !!params.id, queryKey: getGetFormQueryKey(params.id) },
  });
  const { data: themes } = useListThemes();

  const patchQueryData = (updater: (old: any) => any) => {
    queryClient.setQueryData(getGetFormQueryKey(params.id), updater);
  };

  const updateForm = useUpdateForm({
    mutation: {
      onSuccess: () => toast.success("Settings saved"),
      onError: () => toast.error("Failed to save settings"),
    },
  });

  const publishForm = usePublishForm({
    mutation: {
      onSuccess: () => {
        toast.success("Form published! Share your link.");
        queryClient.invalidateQueries({ queryKey: getGetFormQueryKey(params.id) });
      },
      onError: () => toast.error("Failed to publish"),
    },
  });

  const unpublishForm = useUnpublishForm({
    mutation: {
      onSuccess: () => {
        toast.success("Form unpublished");
        queryClient.invalidateQueries({ queryKey: getGetFormQueryKey(params.id) });
      },
      onError: () => toast.error("Failed to unpublish"),
    },
  });

  const createField = useCreateField({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetFormQueryKey(params.id) });
        setActiveFieldId(data.id);
        setActiveTab("field");
      },
      onError: () => toast.error("Failed to add field"),
    },
  });

  const updateField = useUpdateField({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetFormQueryKey(params.id) }),
    },
  });

  const deleteField = useDeleteField({
    mutation: {
      onSuccess: () => {
        toast.success("Field deleted");
        queryClient.invalidateQueries({ queryKey: getGetFormQueryKey(params.id) });
        setActiveFieldId(null);
      },
    },
  });

  const reorderFields = useReorderFields({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetFormQueryKey(params.id) }),
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !form?.fields) return;
    const oldIdx = form.fields.findIndex((f: any) => f.id === active.id);
    const newIdx = form.fields.findIndex((f: any) => f.id === over.id);
    const newOrder = arrayMove(form.fields, oldIdx, newIdx);
    patchQueryData((old: any) => old ? { ...old, fields: newOrder } : old);
    reorderFields.mutate({ formId: params.id, data: { fieldIds: newOrder.map((f: any) => f.id) } });
  };

  const updateFnRef = useRef(updateField.mutate);
  updateFnRef.current = updateField.mutate;
  const saveField = useCallback((id: string, data: any) => updateFnRef.current({ id, data }), []);

  const updateFormFnRef = useRef(updateForm.mutate);
  updateFormFnRef.current = updateForm.mutate;
  const saveFormSettings = useCallback((id: string, data: any) => updateFormFnRef.current({ id, data }), []);

  const handleAddField = (type: string) => {
    const order = form?.fields?.length ?? 0;
    createField.mutate({
      formId: params.id,
      data: {
        type: type as any,
        label: `${FIELD_TYPES.find(t => t.type === type)?.label || type} question`,
        order,
        isRequired: false,
        config:
          ["SINGLE_SELECT", "MULTI_SELECT", "DROPDOWN", "CHECKBOX"].includes(type)
            ? { options: ["Option A", "Option B", "Option C"] }
            : type === "RATING" ? { max: 5 } : {},
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!form) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Form not found</p>
      </div>
    );
  }

  const fields = [...(form.fields || [])].sort((a: any, b: any) => a.order - b.order);
  const activeField = fields.find((f: any) => f.id === activeFieldId);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/f/${form.slug}`);
    toast.success("Link copied!");
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4 border-b bg-white shadow-sm z-20">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => router.push("/dashboard")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="h-5 w-px bg-slate-200" />
          <div className="max-w-[180px] sm:max-w-xs">
            <Input
              className="font-bold text-sm border-0 shadow-none px-2 py-0 h-auto focus-visible:ring-0 bg-transparent text-slate-900 truncate"
              value={form.title}
              onChange={(e) => patchQueryData((old: any) => old ? { ...old, title: e.target.value } : old)}
              onBlur={(e) => saveFormSettings(form.id, { title: e.target.value })}
            />
          </div>
          {form.status === "PUBLISHED" ? (
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs shrink-0">
              <CheckCircle2 className="h-3 w-3 mr-1" /> Live
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-xs shrink-0">Draft</Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {form.status === "PUBLISHED" && (
            <>
              <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs hidden sm:flex" onClick={handleCopyLink}>
                Copy Link
              </Button>
              <ShareQRModal slug={form.slug} formTitle={form.title} />
            </>
          )}
          <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs hidden sm:flex" asChild>
            <a href={`/f/${form.slug}`} target="_blank" rel="noopener noreferrer">
              <Eye className="h-3.5 w-3.5 mr-1.5" /> Preview
            </a>
          </Button>
          {form.status === "PUBLISHED" ? (
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-lg text-xs text-amber-600 border-amber-200 hover:bg-amber-50"
              disabled={unpublishForm.isPending}
              onClick={() => unpublishForm.mutate({ id: form.id })}
            >
              {unpublishForm.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              Unpublish
            </Button>
          ) : (
            <Button
              size="sm"
              className="h-8 rounded-lg text-xs font-semibold"
              disabled={publishForm.isPending || fields.length === 0}
              onClick={() => publishForm.mutate({ id: form.id, data: { visibility: "PUBLIC" } })}
            >
              {publishForm.isPending ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <Globe className="h-3.5 w-3.5 mr-1.5" />
              )}
              Publish
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left panel: field list */}
        <div className="w-64 shrink-0 border-r bg-white flex flex-col overflow-hidden z-10">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Questions ({fields.length})
            </h2>
          </div>

          {/* Scrollable field list */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={fields.map((f: any) => f.id)} strategy={verticalListSortingStrategy}>
                {fields.map((field: any) => (
                  <SortableFieldCard
                    key={field.id}
                    field={field}
                    isActive={activeFieldId === field.id}
                    onClick={() => { setActiveFieldId(field.id); setActiveTab("field"); }}
                    onDelete={(id) => deleteField.mutate({ id })}
                  />
                ))}
              </SortableContext>
            </DndContext>

            {fields.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10 text-center text-slate-400">
                <LayoutTemplate className="h-8 w-8 opacity-30 mb-2" />
                <p className="text-xs">Add your first question below</p>
              </div>
            )}
          </div>

          {/* Add field: field type grid */}
          <div className="border-t p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">Add field</p>
            <div className="grid grid-cols-2 gap-1.5">
              {FIELD_TYPES.map((ft) => (
                <button
                  key={ft.type}
                  disabled={createField.isPending}
                  onClick={() => handleAddField(ft.type)}
                  className={`flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 transition-all text-left group`}
                >
                  <div className={`w-6 h-6 rounded-md ${ft.bg} flex items-center justify-center shrink-0`}>
                    <ft.icon className={`h-3.5 w-3.5 ${ft.color}`} />
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 truncate">{ft.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Center: canvas */}
        <main className="flex-1 overflow-y-auto bg-slate-50">
          <div className="max-w-2xl mx-auto px-6 py-8">
            {/* Form title + desc editable */}
            <div className="mb-8">
              <Input
                className="text-3xl font-black border-0 border-b-2 border-transparent hover:border-slate-200 focus-visible:border-primary focus-visible:ring-0 rounded-none px-0 py-2 shadow-none bg-transparent text-slate-900 placeholder:text-slate-300"
                placeholder="Untitled Form"
                value={form.title}
                onChange={(e) => patchQueryData((old: any) => old ? { ...old, title: e.target.value } : old)}
                onBlur={(e) => saveFormSettings(form.id, { title: e.target.value })}
              />
              <Textarea
                className="text-base text-slate-500 border-0 border-b-2 border-transparent hover:border-slate-200 focus-visible:border-primary focus-visible:ring-0 rounded-none px-0 py-2 shadow-none resize-none bg-transparent placeholder:text-slate-300 min-h-[40px] mt-1"
                placeholder="Form description (optional)…"
                value={form.description || ""}
                onChange={(e) => patchQueryData((old: any) => old ? { ...old, description: e.target.value } : old)}
                onBlur={(e) => saveFormSettings(form.id, { description: e.target.value })}
              />
            </div>

            {/* Field previews */}
            {fields.length === 0 ? (
              <div className="border-2 border-dashed border-slate-200 rounded-2xl py-20 text-center">
                <LayoutTemplate className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-400 font-medium">Add questions from the left panel</p>
                <p className="text-slate-300 text-sm mt-1">Your form will be shown one question at a time</p>
              </div>
            ) : (
              <div className="space-y-4">
                {fields.map((field: any, idx: number) => (
                  <div
                    key={field.id}
                    className={`relative cursor-pointer transition-all rounded-2xl ${
                      activeFieldId === field.id
                        ? "ring-2 ring-primary ring-offset-2"
                        : "hover:ring-2 hover:ring-slate-200 hover:ring-offset-2"
                    }`}
                    onClick={() => { setActiveFieldId(field.id); setActiveTab("field"); }}
                  >
                    <div className="absolute -left-8 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-300 w-6 text-right">
                      {idx + 1}
                    </div>
                    <FieldPreview field={field} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>

        {/* Right panel: properties */}
        <aside className="w-72 shrink-0 border-l bg-white flex flex-col overflow-hidden z-10">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex flex-col h-full">
            <div className="border-b px-3 pt-3 pb-0 shrink-0">
              <TabsList className="w-full grid grid-cols-2 h-9 rounded-lg">
                <TabsTrigger value="field" className="text-xs rounded-md gap-1.5">
                  <Settings2 className="h-3.5 w-3.5" /> Field
                </TabsTrigger>
                <TabsTrigger value="settings" className="text-xs rounded-md gap-1.5">
                  <Palette className="h-3.5 w-3.5" /> Form
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Field properties */}
            <TabsContent value="field" className="flex-1 overflow-y-auto m-0 p-4 space-y-5">
              {!activeField ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 py-10">
                  <Settings2 className="h-8 w-8 opacity-20 mb-3" />
                  <p className="text-sm font-medium">Select a question</p>
                  <p className="text-xs mt-1 opacity-70">Click any question to edit its properties</p>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Basic Info</p>
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-600">Question label</Label>
                          <Input
                            className="h-9 rounded-lg text-sm"
                            value={activeField.label}
                            onChange={(e) => {
                              const val = e.target.value;
                              patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, label: val } : f) } : old);
                            }}
                            onBlur={(e) => saveField(activeField.id, { label: e.target.value })}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-600">Help text</Label>
                          <Textarea
                            className="rounded-lg text-sm min-h-[70px] resize-none"
                            placeholder="Optional guidance for respondents…"
                            value={activeField.helpText || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, helpText: val } : f) } : old);
                            }}
                            onBlur={(e) => saveField(activeField.id, { helpText: e.target.value })}
                          />
                        </div>

                        {!["SINGLE_SELECT", "MULTI_SELECT", "DROPDOWN", "CHECKBOX", "RATING", "DATE"].includes(activeField.type) && (
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-600">Placeholder</Label>
                            <Input
                              className="h-9 rounded-lg text-sm"
                              value={activeField.placeholder || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, placeholder: val } : f) } : old);
                              }}
                              onBlur={(e) => saveField(activeField.id, { placeholder: e.target.value })}
                            />
                          </div>
                        )}

                        <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3 border border-slate-200">
                          <div>
                            <Label className="text-xs font-semibold text-slate-700 cursor-pointer" htmlFor="req-switch">Required</Label>
                            <p className="text-[10px] text-slate-400 mt-0.5">Respondent must answer</p>
                          </div>
                          <Switch
                            id="req-switch"
                            checked={activeField.isRequired}
                            onCheckedChange={(checked) => {
                              patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, isRequired: checked } : f) } : old);
                              saveField(activeField.id, { isRequired: checked });
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Options for select types */}
                    {["SINGLE_SELECT", "MULTI_SELECT", "DROPDOWN", "CHECKBOX"].includes(activeField.type) && (
                      <div className="border-t pt-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Answer Options</p>
                        <div className="space-y-2">
                          {((activeField.config as any)?.options || []).map((opt: string, idx: number) => {
                            const options = (activeField.config as any)?.options || [];
                            return (
                              <div key={idx} className="flex gap-2 items-center">
                                <div className="w-5 h-5 rounded border-2 border-slate-200 shrink-0 flex items-center justify-center">
                                  <span className="text-[10px] text-slate-400 font-bold">{idx + 1}</span>
                                </div>
                                <Input
                                  className="h-8 rounded-lg text-sm flex-1"
                                  value={opt}
                                  onChange={(e) => {
                                    const newOpts = [...options];
                                    newOpts[idx] = e.target.value;
                                    patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, config: { ...(f.config as any), options: newOpts } } : f) } : old);
                                  }}
                                  onBlur={() => saveField(activeField.id, { config: activeField.config })}
                                />
                                {options.length > 1 && (
                                  <button
                                    className="p-1 rounded-md hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors shrink-0"
                                    onClick={() => {
                                      const newOpts = options.filter((_: any, i: number) => i !== idx);
                                      patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, config: { ...(f.config as any), options: newOpts } } : f) } : old);
                                      saveField(activeField.id, { config: { ...activeField.config, options: newOpts } });
                                    }}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                          <button
                            className="flex items-center gap-2 w-full p-2 rounded-lg border-2 border-dashed border-slate-200 text-xs font-medium text-slate-500 hover:border-primary/40 hover:text-primary hover:bg-primary/5 transition-all"
                            onClick={() => {
                              const options = (activeField.config as any)?.options || [];
                              const newOpts = [...options, `Option ${options.length + 1}`];
                              patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, config: { ...(f.config as any), options: newOpts } } : f) } : old);
                              saveField(activeField.id, { config: { ...activeField.config, options: newOpts } });
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" /> Add option
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Rating config */}
                    {activeField.type === "RATING" && (
                      <div className="border-t pt-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Rating Scale</p>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-600">Max rating</Label>
                          <Select
                            value={String((activeField.config as any)?.max || 5)}
                            onValueChange={(val) => {
                              const newCfg = { ...(activeField.config as any), max: parseInt(val) };
                              patchQueryData((old: any) => old ? { ...old, fields: old.fields.map((f: any) => f.id === activeField.id ? { ...f, config: newCfg } : f) } : old);
                              saveField(activeField.id, { config: newCfg });
                            }}
                          >
                            <SelectTrigger className="h-9 rounded-lg text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {[3, 4, 5, 7, 10].map((n) => (
                                <SelectItem key={n} value={String(n)}>{n} stars</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </TabsContent>

            {/* Form settings */}
            <TabsContent value="settings" className="flex-1 overflow-y-auto m-0 p-4 space-y-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Appearance</p>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-600">Theme</Label>
                    <Select
                      value={form.themeId || "none"}
                      onValueChange={(val) => {
                        const themeId = val === "none" ? null : val;
                        patchQueryData((old: any) => old ? { ...old, themeId } : old);
                        saveFormSettings(form.id, { themeId });
                      }}
                    >
                      <SelectTrigger className="h-9 rounded-lg text-sm">
                        <SelectValue placeholder="Default Theme" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Default Theme</SelectItem>
                        {themes?.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t.primaryColor }} />
                              {t.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <div>
                      <Label className="text-xs font-semibold text-slate-700 cursor-pointer" htmlFor="progress-switch">Progress bar</Label>
                      <p className="text-[10px] text-slate-400 mt-0.5">Show fill progress to respondents</p>
                    </div>
                    <Switch
                      id="progress-switch"
                      checked={form.showProgressBar}
                      onCheckedChange={(checked) => {
                        patchQueryData((old: any) => old ? { ...old, showProgressBar: checked } : old);
                        saveFormSettings(form.id, { showProgressBar: checked });
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">After Submission</p>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-600">Confirmation message</Label>
                    <Textarea
                      className="rounded-lg text-sm min-h-[80px] resize-none"
                      placeholder="Thanks for your response!"
                      value={form.confirmationMessage || ""}
                      onChange={(e) => patchQueryData((old: any) => old ? { ...old, confirmationMessage: e.target.value } : old)}
                      onBlur={(e) => saveFormSettings(form.id, { confirmationMessage: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-600">Redirect URL</Label>
                    <Input
                      className="h-9 rounded-lg text-sm"
                      placeholder="https://example.com"
                      value={form.redirectUrl || ""}
                      onChange={(e) => patchQueryData((old: any) => old ? { ...old, redirectUrl: e.target.value } : old)}
                      onBlur={(e) => saveFormSettings(form.id, { redirectUrl: e.target.value })}
                    />
                    <p className="text-[10px] text-slate-400">Redirect respondents after submission</p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Access Control</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <div>
                      <Label className="text-xs font-semibold text-slate-700 cursor-pointer" htmlFor="pwd-switch">Password protected</Label>
                      <p className="text-[10px] text-slate-400 mt-0.5">Require a password to fill this form</p>
                    </div>
                    <Switch
                      id="pwd-switch"
                      checked={(form as any).isPasswordProtected || false}
                      onCheckedChange={(checked) => {
                        patchQueryData((old: any) => old ? { ...old, isPasswordProtected: checked } : old);
                        saveFormSettings(form.id, { isPasswordProtected: checked });
                      }}
                    />
                  </div>
                  {(form as any).isPasswordProtected && (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">Form password</Label>
                      <Input
                        className="h-9 rounded-lg text-sm"
                        type="password"
                        placeholder="Enter password..."
                        value={(form as any).password || ""}
                        onChange={(e) => patchQueryData((old: any) => old ? { ...old, password: e.target.value } : old)}
                        onBlur={(e) => saveFormSettings(form.id, { password: e.target.value })}
                      />
                      <p className="text-[10px] text-slate-400">Respondents must enter this password to access the form</p>
                    </div>
                  )}
                </div>
              </div>

              {form.status === "PUBLISHED" && (
                <div className="border-t pt-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Share</p>
                  <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-2">
                    <p className="text-xs font-semibold text-slate-600">Public link</p>
                    <div className="flex items-center gap-2">
                      <code className="text-[11px] text-primary bg-primary/5 rounded-lg px-2 py-1.5 flex-1 truncate">
                        /f/{form.slug}
                      </code>
                      <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg shrink-0" onClick={handleCopyLink}>
                        Copy
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" className="w-full h-8 text-xs rounded-lg mt-1" asChild>
                      <a href={`/f/${form.slug}`} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Open form
                      </a>
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </aside>
      </div>
    </div>
  );
}



