import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Search, Users as UsersIcon } from "lucide-react";
import { apiRequest, courseCategories, isUserEnrolled, type Course } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCourses } from "@/lib/lms-data";
import { requireAuth } from "@/lib/route-guard";

export const Route = createFileRoute("/courses")({
  head: () => ({
    meta: [
      { title: "Courses - Lumen LMS" },
      { name: "description", content: "Browse all available courses across disciplines." },
    ],
  }),
  beforeLoad: requireAuth,
  component: CoursesPage,
});

function CoursesPage() {
  const queryClient = useQueryClient();
  const { token, user, ready } = useAuth();
  const coursesQuery = useCourses();
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const courses = coursesQuery.data ?? [];
  const categories = courseCategories.filter(
    (category) => category === "All" || courses.some((course) => course.category === category),
  );
  const filtered = courses.filter(
    (course) =>
      (cat === "All" || course.category === cat) &&
      (course.title.toLowerCase().includes(q.toLowerCase()) ||
        course.description.toLowerCase().includes(q.toLowerCase())),
  );

  const createCourse = useMutation({
    mutationFn: () =>
      apiRequest("/courses/create", {
        method: "POST",
        token,
        body: { title, description },
      }),
    onSuccess: async () => {
      setTitle("");
      setDescription("");
      await queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });

  const enrollment = useMutation({
    mutationFn: ({ course, enrolled }: { course: Course; enrolled: boolean }) =>
      apiRequest(`/courses/${course.id}/${enrolled ? "unenroll" : "enroll"}`, {
        method: "POST",
        token,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });

  if (!ready) return <div className="p-8 text-sm text-muted-foreground">Loading...</div>;

  if (!user) {
    return (
      <div className="p-8">
        <h1 className="font-display text-4xl font-bold">Courses</h1>
        <p className="mt-2 text-muted-foreground">Sign in to browse and manage courses.</p>
        <Link
          to="/login"
          className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Courses</h1>
          <p className="mt-2 text-muted-foreground">
            Explore tracks stored in your MongoDB backend.
          </p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search courses..."
            className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none transition focus:border-primary"
          />
        </div>
      </div>

      {user.role === "teacher" && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            createCourse.mutate();
          }}
          className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-[1fr_2fr_auto]"
        >
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            minLength={3}
            placeholder="Course title"
            className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
          />
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            required
            minLength={10}
            placeholder="Course description"
            className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
          />
          <button
            disabled={createCourse.isPending}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {createCourse.isPending ? "Creating..." : "Create"}
          </button>
          {createCourse.error && (
            <p className="md:col-span-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              {(createCourse.error as Error).message}
            </p>
          )}
        </form>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setCat(category)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              cat === category
                ? "bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {coursesQuery.isLoading ? (
        <div className="mt-8 text-sm text-muted-foreground">Loading courses...</div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const enrolled = isUserEnrolled(course, user);
            return (
              <div
                key={course.id}
                className="group overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)]"
              >
                <Link to="/courses/$courseId" params={{ courseId: course.id }} className="block">
                  <div className={`relative h-36 bg-gradient-to-br ${course.color}`}>
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,white,transparent_50%)] opacity-20" />
                    <div className="absolute bottom-3 left-4">
                      <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur">
                        {course.category}
                      </span>
                    </div>
                  </div>
                  <div className="p-5 pb-3">
                    <h3 className="font-display text-lg font-semibold leading-tight transition group-hover:text-primary">
                      {course.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {course.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                      <span className="truncate font-medium text-foreground">
                        {course.teacher?.name ?? "Instructor"}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3 w-3" />
                          {course.lessons}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <UsersIcon className="h-3 w-3" />
                          {course.studentIds.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
                {user.role === "student" && (
                  <div className="px-5 pb-5">
                    <button
                      disabled={enrollment.isPending}
                      onClick={() => enrollment.mutate({ course, enrolled })}
                      className={`w-full rounded-lg px-4 py-2 text-sm font-semibold transition ${
                        enrolled
                          ? "border border-border bg-background text-foreground hover:bg-muted"
                          : "bg-primary text-primary-foreground hover:opacity-90"
                      } disabled:opacity-60`}
                    >
                      {enrolled ? "Unenroll" : "Enroll"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
