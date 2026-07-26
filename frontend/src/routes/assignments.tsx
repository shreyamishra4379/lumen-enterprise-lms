import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useCallback, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle, BookOpen, Calendar, CheckCircle2, ChevronDown,
  ChevronUp, Clock, FileText, Loader2, Plus, Search, Send,
  Star, Trash2, Upload, X, ClipboardList, TrendingUp,
  AlertTriangle, BarChart3,
} from "lucide-react";
import { apiRequest, type Assignment, type Course } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAssignments, useCourses } from "@/lib/lms-data";
import { requireAuth } from "@/lib/route-guard";

export const Route = createFileRoute("/assignments")({
  head: () => ({
    meta: [
      { title: "Assignments - Lumen LMS" },
      { name: "description", content: "Track and manage course assignments." },
    ],
  }),
  beforeLoad: requireAuth,
  component: AssignmentsPage,
});

// ── Types ────────────────────────────────────────────────────────────────────
type UploadedFile = { name: string; size: number; type: string };
type StatusFilter = "all" | "upcoming" | "overdue";
type SortKey = "deadline" | "points" | "title";

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function assignmentStatus(a: Assignment): "submitted" | "overdue" | "upcoming" | "active" {
  if (a.submitted) return "submitted";
  const now = new Date();
  const dl = new Date(a.deadline);
  if (dl < now) return "overdue";
  const diffDays = (dl.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 3) return "upcoming";
  return "active";
}

const STATUS_META = {
  submitted: { label: "Submitted", dot: "bg-success", text: "text-success", bg: "bg-success/10" },
  overdue:   { label: "Overdue",   dot: "bg-destructive", text: "text-destructive", bg: "bg-destructive/10" },
  upcoming:  { label: "Due Soon",  dot: "bg-warning", text: "text-warning-foreground", bg: "bg-warning/15" },
  active:    { label: "Active",    dot: "bg-primary", text: "text-primary", bg: "bg-primary/10" },
};

// ── Sub-components ────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: keyof typeof STATUS_META }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${m.bg} ${m.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {[1,2,3,4,5].map(i => (
        <td key={i} className="px-6 py-4">
          <div className="h-4 rounded-lg bg-muted" />
        </td>
      ))}
    </tr>
  );
}

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: number; color: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold font-display">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

// ── Create Assignment Form ────────────────────────────────────────────────────
function CreateAssignmentForm({
  courses,
  token,
  onSuccess,
  onCancel,
}: {
  courses: Course[];
  token: string | null;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle]           = useState("");
  const [description, setDescription] = useState("");
  const [courseId, setCourseId]     = useState("");
  const [deadline, setDeadline]     = useState(
    () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [points, setPoints]         = useState("100");
  const [files, setFiles]           = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [touched, setTouched]       = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const queryClient = useQueryClient();

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [description]);

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest("/assignments/create", {
        method: "POST",
        token,
        body: { title, description, course: courseId, deadline, points: Number(points) },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["assignments"] });
      onSuccess();
    },
  });

  const handleFiles = useCallback((incoming: FileList | null) => {
    if (!incoming) return;
    const allowed = ["application/pdf","application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip","image/png","image/jpeg","image/gif","image/webp"];
    Array.from(incoming).forEach(f => {
      if (allowed.includes(f.type) || f.name.endsWith(".zip"))
        setFiles(prev => [...prev, { name: f.name, size: f.size, type: f.type }]);
    });
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const isValid = title.trim().length >= 3 && courseId && deadline && description.trim().length >= 5;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form
      onSubmit={e => { e.preventDefault(); if (isValid) createMutation.mutate(); }}
      className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-elevated)]"
      noValidate
    >
      {/* Form header */}
      <div className="flex items-center justify-between border-b border-border bg-muted/30 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ClipboardList className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold">New Assignment</h2>
            <p className="text-xs text-muted-foreground">Fill in the details below</p>
          </div>
        </div>
        <button type="button" onClick={onCancel}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Close form">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-6">
        {/* Section 1: Basic Information */}
        <p className="mb-4 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Basic Information
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-title" className="text-xs font-medium text-foreground">
              Assignment Title <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <FileText className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="a-title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                onBlur={() => setTouched(t => ({ ...t, title: true }))}
                placeholder="e.g. Build a REST API"
                className={`h-11 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none transition focus:ring-2 focus:ring-primary/20 ${
                  touched.title && title.trim().length < 3
                    ? "border-destructive focus:border-destructive"
                    : "border-border focus:border-primary"
                }`}
              />
            </div>
            {touched.title && title.trim().length < 3 && (
              <p className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3 w-3" /> At least 3 characters required
              </p>
            )}
            <p className="text-xs text-muted-foreground">Give your assignment a clear, descriptive title</p>
          </div>

          {/* Course */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-course" className="text-xs font-medium text-foreground">
              Course <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <BookOpen className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <select
                id="a-course"
                value={courseId}
                onChange={e => setCourseId(e.target.value)}
                onBlur={() => setTouched(t => ({ ...t, course: true }))}
                className={`h-11 w-full appearance-none rounded-xl border bg-background pl-9 pr-8 text-sm outline-none transition focus:ring-2 focus:ring-primary/20 ${
                  touched.course && !courseId
                    ? "border-destructive focus:border-destructive"
                    : "border-border focus:border-primary"
                }`}
              >
                <option value="">Select a course…</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
            {courses.length === 0 ? (
              <p className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3 w-3" />
                No courses yet.{" "}
                <Link to="/courses" className="underline hover:text-destructive/80">Create one first.</Link>
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Students enrolled in this course will see this assignment</p>
            )}
          </div>
        </div>

        {/* Section 2: Assignment Details */}
        <p className="mb-4 mt-6 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Assignment Details
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Deadline */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-deadline" className="text-xs font-medium text-foreground">
              Deadline <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="a-deadline"
                type="date"
                value={deadline}
                min={today}
                onChange={e => setDeadline(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <p className="text-xs text-muted-foreground">Past dates are disabled</p>
          </div>

          {/* Points */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="a-points" className="text-xs font-medium text-foreground">
              Points
            </label>
            <div className="relative">
              <Star className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="a-points"
                type="number"
                value={points}
                onChange={e => setPoints(String(Math.max(0, Number(e.target.value))))}
                min="0"
                max="1000"
                className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <p className="text-xs text-muted-foreground">Maximum score students can earn (0–1000)</p>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <div className="flex items-center justify-between">
              <label htmlFor="a-desc" className="text-xs font-medium text-foreground">
                Description <span className="text-destructive">*</span>
              </label>
              <span className={`text-xs ${description.length > 900 ? "text-destructive" : "text-muted-foreground"}`}>
                {description.length}/1000
              </span>
            </div>
            <textarea
              id="a-desc"
              ref={textareaRef}
              value={description}
              onChange={e => setDescription(e.target.value.slice(0, 1000))}
              onBlur={() => setTouched(t => ({ ...t, description: true }))}
              placeholder="Describe what students need to do, submission requirements, and grading criteria…"
              rows={4}
              className={`min-h-[100px] w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-primary/20 ${
                touched.description && description.trim().length < 5
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-primary"
              }`}
            />
            {touched.description && description.trim().length < 5 && (
              <p className="flex items-center gap-1 text-xs text-destructive">
                <AlertCircle className="h-3 w-3" /> Description must be at least 5 characters
              </p>
            )}
          </div>
        </div>

        {/* File Upload */}
        <div className="mt-4 flex flex-col gap-1.5">
          <label className="text-xs font-medium text-foreground">Attachments (optional)</label>
          <div
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 transition ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50"
            }`}
            role="button"
            tabIndex={0}
            aria-label="Upload files"
            onKeyDown={e => e.key === "Enter" && fileRef.current?.click()}
          >
            <Upload className={`h-6 w-6 ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
            <p className="text-sm font-medium">
              {isDragging ? "Drop files here" : "Drag & drop or click to upload"}
            </p>
            <p className="text-xs text-muted-foreground">PDF, DOCX, ZIP, Images — up to 10MB each</p>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg,.gif,.webp"
              className="hidden"
              onChange={e => handleFiles(e.target.files)}
            />
          </div>
          {files.length > 0 && (
            <ul className="mt-2 space-y-2">
              {files.map((f, i) => (
                <li key={i} className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-2.5 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium">{f.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(f.size)}</span>
                  </div>
                  <button type="button" onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                    className="ml-3 shrink-0 rounded-lg p-1 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Remove ${f.name}`}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Error */}
        {createMutation.error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {(createMutation.error as Error).message}
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={createMutation.isPending || !isValid || courses.length === 0}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none"
          >
            {createMutation.isPending ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Publishing…</>
            ) : (
              <><Plus className="h-4 w-4" /> Publish Assignment</>
            )}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-xl border border-border bg-background px-5 text-sm font-medium transition hover:bg-muted"
          >
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────
function EmptyState({ onNew, isTeacher }: { onNew: () => void; isTeacher: boolean }) {
  return (
    <tr>
      <td colSpan={6}>
        <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <ClipboardList className="h-8 w-8" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold">No assignments yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {isTeacher
                ? "Create your first assignment to get started."
                : "No assignments found for your enrolled courses."}
            </p>
          </div>
          {isTeacher && (
            <button
              onClick={onNew}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> Create Assignment
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
function AssignmentsPage() {
  const { user, token, ready } = useAuth();
  const queryClient = useQueryClient();
  const assignmentsQuery = useAssignments();
  const coursesQuery = useCourses();

  const [showForm, setShowForm]       = useState(false);
  const [search, setSearch]           = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [sortKey, setSortKey]         = useState<SortKey>("deadline");
  const [sortAsc, setSortAsc]         = useState(true);

  const submitMutation = useMutation({
    mutationFn: (assignmentId: string) =>
      apiRequest(`/assignments/${assignmentId}/submit`, {
        method: "POST", token, body: {},
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
  });

  if (!ready) {
    return (
      <div className="px-4 py-8 md:px-8">
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  const allAssignments = assignmentsQuery.data ?? [];
  const allCourses     = coursesQuery.data ?? [];
  const isTeacher      = user?.role === "teacher";
  const myCourses      = allCourses.filter(c => isTeacher && c.teacherId === user?.id);

  // Stats
  const total    = allAssignments.length;
  const active   = allAssignments.filter(a => assignmentStatus(a) === "active").length;
  const upcoming = allAssignments.filter(a => assignmentStatus(a) === "upcoming").length;
  const overdue  = allAssignments.filter(a => assignmentStatus(a) === "overdue").length;

  // Filter + sort
  const filtered = allAssignments
    .filter(a => {
      const st = assignmentStatus(a);
      const matchStatus =
        statusFilter === "all" ? true :
        statusFilter === "upcoming" ? (st === "upcoming" || st === "active") :
        statusFilter === "overdue" ? st === "overdue" : true;
      const matchCourse = courseFilter === "all" || a.courseId === courseFilter;
      const matchSearch = !search ||
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.description.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchCourse && matchSearch;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortKey === "deadline") cmp = new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      if (sortKey === "points")   cmp = a.points - b.points;
      if (sortKey === "title")    cmp = a.title.localeCompare(b.title);
      return sortAsc ? cmp : -cmp;
    });

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(v => !v);
    else { setSortKey(key); setSortAsc(true); }
  }

  function SortTh({ label, sk }: { label: string; sk: SortKey }) {
    const active = sortKey === sk;
    return (
      <th
        className="cursor-pointer select-none px-6 py-3 transition hover:text-foreground"
        onClick={() => toggleSort(sk)}
        aria-sort={active ? (sortAsc ? "ascending" : "descending") : "none"}
      >
        <span className="inline-flex items-center gap-1">
          {label}
          {active ? (sortAsc ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : null}
        </span>
      </th>
    );
  }

  return (
    <div className="px-4 py-8 md:px-8">

      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Assignments</h1>
          <p className="mt-1.5 text-muted-foreground">
            {isTeacher ? "Manage and publish assignments for your courses." : "Track and submit your course assignments."}
          </p>
        </div>
        {isTeacher && (
          <button
            onClick={() => setShowForm(v => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition hover:opacity-90 hover:-translate-y-px active:translate-y-0"
          >
            <Plus className="h-4 w-4" />
            New Assignment
          </button>
        )}
      </div>

      {/* ── Stats (teacher) ── */}
      {isTeacher && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={BarChart3}      label="Total"    value={total}    color="bg-primary/10 text-primary" />
          <StatCard icon={CheckCircle2}   label="Active"   value={active}   color="bg-success/10 text-success" />
          <StatCard icon={Clock}          label="Due Soon" value={upcoming} color="bg-warning/15 text-warning-foreground" />
          <StatCard icon={AlertTriangle}  label="Overdue"  value={overdue}  color="bg-destructive/10 text-destructive" />
        </div>
      )}

      {/* ── Create Form ── */}
      {isTeacher && showForm && (
        <CreateAssignmentForm
          courses={myCourses}
          token={token}
          onSuccess={() => setShowForm(false)}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* ── Filters & Search ── */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search assignments…"
            className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {search && (
            <button onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Status filter */}
        <div className="inline-flex rounded-xl border border-border bg-card p-1">
          {(["all", "upcoming", "overdue"] as StatusFilter[]).map(f => (
            <button key={f} onClick={() => setStatusFilter(f)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f === "upcoming" ? "Active" : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Course filter */}
        {allCourses.length > 0 && (
          <select
            value={courseFilter}
            onChange={e => setCourseFilter(e.target.value)}
            className="h-10 rounded-xl border border-border bg-card px-3 text-xs font-medium text-muted-foreground outline-none transition focus:border-primary"
          >
            <option value="all">All Courses</option>
            {allCourses.map(c => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        )}
      </div>

      {/* ── Table ── */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
        <div className="overflow-x-auto">
          <table className="w-full" role="table" aria-label="Assignments list">
            <thead className="border-b border-border bg-muted/40 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <SortTh label="Assignment" sk="title" />
                <th className="hidden px-6 py-3 md:table-cell">Course</th>
                <SortTh label="Deadline" sk="deadline" />
                <SortTh label="Points" sk="points" />
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {assignmentsQuery.isLoading && (
                <>{[1,2,3].map(i => <SkeletonRow key={i} />)}</>
              )}
              {!assignmentsQuery.isLoading && filtered.length === 0 && (
                <EmptyState onNew={() => setShowForm(true)} isTeacher={isTeacher} />
              )}
              {filtered.map(a => {
                const course = allCourses.find(c => c.id === a.courseId);
                const status = assignmentStatus(a);
                const isSubmitting = submitMutation.isPending && submitMutation.variables === a.id;
                return (
                  <tr key={a.id}
                    className="group transition-colors duration-150 hover:bg-muted/30"
                    tabIndex={0}
                    role="row"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-1 shrink-0 rounded-full bg-gradient-to-b ${course?.color ?? "from-primary to-primary-glow"}`} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{a.title}</p>
                          <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-muted-foreground">{a.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-6 py-4 md:table-cell">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 text-xs font-medium">
                        <BookOpen className="h-3 w-3 text-muted-foreground" />
                        {course?.title ?? a.courseTitle}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1.5 text-sm">
                        <Clock className={`h-3.5 w-3.5 shrink-0 ${
                          status === "overdue" ? "text-destructive" : "text-muted-foreground"
                        }`} />
                        <span className={status === "overdue" ? "font-medium text-destructive" : ""}>
                          {new Date(a.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1 text-sm font-semibold">
                        <Star className="h-3.5 w-3.5 text-warning" />
                        {a.points}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={status} />
                    </td>
                    <td className="px-6 py-4">
                      {user?.role === "student" && !a.submitted && (
                        <button
                          disabled={isSubmitting}
                          onClick={() => submitMutation.mutate(a.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                          aria-label={`Submit ${a.title}`}
                        >
                          {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                          {isSubmitting ? "Submitting…" : "Submit"}
                        </button>
                      )}
                      {user?.role === "student" && a.submitted && (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Result count */}
        {!assignmentsQuery.isLoading && filtered.length > 0 && (
          <div className="border-t border-border bg-muted/20 px-6 py-3 text-xs text-muted-foreground">
            Showing {filtered.length} of {allAssignments.length} assignment{allAssignments.length !== 1 ? "s" : ""}
            {search && ` matching "${search}"`}
          </div>
        )}
      </div>

      {/* submit error */}
      {submitMutation.error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {(submitMutation.error as Error).message}
        </div>
      )}
    </div>
  );
}
