import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  Brain,
  TrendingUp,
  Clock,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAssignments, useCourses, useQuizzes } from "@/lib/lms-data";
import { requireAuth } from "@/lib/route-guard";
import type { Course } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard - Lumen LMS" },
      {
        name: "description",
        content: "Your learning dashboard with active courses, upcoming assignments and quizzes.",
      },
    ],
  }),
  beforeLoad: requireAuth,
  component: Dashboard,
});

function Stat({
  label,
  value,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 font-display text-3xl font-bold tracking-tight">{value}</div>
      {trend && <div className="mt-1 text-xs text-success">{trend}</div>}
    </div>
  );
}

function Dashboard() {
  const { user, ready } = useAuth();
  const coursesQuery = useCourses();
  const assignmentsQuery = useAssignments();
  const quizzesQuery = useQuizzes();

  if (!ready || coursesQuery.isLoading || assignmentsQuery.isLoading || quizzesQuery.isLoading) {
    return <PageState title="Fetching live LMS data..." />;
  }

  const courses = coursesQuery.data ?? [];
  const assignments = assignmentsQuery.data ?? [];
  const quizzes = quizzesQuery.data ?? [];
  const visibleCourses = getVisibleCourses(courses, user.id, user.role);
  const upcoming = [...assignments]
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 4);
  const completed = assignments.filter((assignment) => assignment.submitted).length;
  const completion = assignments.length ? Math.round((completed / assignments.length) * 100) : 0;

  return (
    <div className="px-4 py-8 md:px-8">
      <div
        className="relative overflow-hidden rounded-3xl p-8 md:p-12"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="relative max-w-2xl text-primary-foreground">
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-medium uppercase tracking-widest backdrop-blur">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">
            Welcome back, {user.name.split(" ")[0]}.
          </h1>
          <p className="mt-3 text-base text-primary-foreground/80 md:text-lg">
            You have {assignments.length} assignments and {quizzes.length} quizzes available from
            the backend.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-white/90"
            >
              Browse courses <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/assignments"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10"
            >
              View assignments
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label={user.role === "teacher" ? "Managed courses" : "Enrolled courses"}
          value={String(visibleCourses.length)}
          icon={BookOpen}
        />
        <Stat label="Assignments" value={String(assignments.length)} icon={ClipboardList} />
        <Stat label="Quizzes" value={String(quizzes.length)} icon={Brain} />
        <Stat label="Completion" value={`${completion}%`} icon={TrendingUp} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">
              {user.role === "teacher" ? "Your courses" : "Continue learning"}
            </h2>
            <Link to="/courses" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {visibleCourses.slice(0, 4).map((course) => (
              <Link
                key={course.id}
                to="/courses/$courseId"
                params={{ courseId: course.id }}
                className="group overflow-hidden rounded-2xl border border-border bg-card transition hover:shadow-[var(--shadow-elevated)]"
              >
                <div className={`h-24 bg-gradient-to-br ${course.color}`} />
                <div className="p-5">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {course.category}
                  </span>
                  <h3 className="mt-1 font-display text-base font-semibold leading-tight">
                    {course.title}
                  </h3>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-semibold">{course.progress}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-primary-glow transition-all"
                        style={{ width: `${course.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
            {visibleCourses.length === 0 && (
              <EmptyCard message="No courses yet. Browse the course catalog to get started." />
            )}
          </div>
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Upcoming</h2>
            <Link to="/assignments" className="text-sm font-medium text-primary hover:underline">
              All
            </Link>
          </div>
          <div className="space-y-3">
            {upcoming.map((assignment) => (
              <div
                key={assignment.id}
                className="rounded-xl border border-border bg-card p-4 transition hover:border-primary/40"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 h-10 w-1 rounded-full bg-gradient-to-b from-primary to-primary-glow" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="truncate">{assignment.courseTitle}</span>
                    </div>
                    <h4 className="mt-0.5 truncate font-medium">{assignment.title}</h4>
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(assignment.deadline).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span>{assignment.points} pts</span>
                      {assignment.submitted && (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="h-3 w-3" /> Done
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {upcoming.length === 0 && (
              <EmptyCard message="No assignments found for this account." />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function getVisibleCourses(courses: Course[], userId: string, role: string) {
  if (role === "teacher") return courses.filter((course) => course.teacherId === userId);
  if (role === "student") return courses.filter((course) => course.studentIds.includes(userId));
  return courses;
}

function EmptyCard({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
      {message}
    </div>
  );
}

function PageState({ title }: { title: string }) {
  return <div className="p-8 text-sm text-muted-foreground">{title}</div>;
}
