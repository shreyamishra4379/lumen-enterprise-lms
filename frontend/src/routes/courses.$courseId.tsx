import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Award, BookOpen, Brain, ClipboardList, Clock, Plus, Users as UsersIcon } from "lucide-react";
import { QuizCard } from "@/components/quiz-card";
import { apiRequest, isUserEnrolled } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAssignments, useCourses, useQuizzes } from "@/lib/lms-data";
import { requireAuth } from "@/lib/route-guard";

export const Route = createFileRoute("/courses/$courseId")({
  head: () => ({
    meta: [
      { title: "Course - Lumen LMS" },
      { name: "description", content: "Course details, assignments and quizzes." },
    ],
  }),
  beforeLoad: requireAuth,
  component: CourseDetail,
});

function CourseDetail() {
  const { courseId } = Route.useParams();
  const queryClient = useQueryClient();
  const { token, user, ready } = useAuth();
  const coursesQuery = useCourses();
  const assignmentsQuery = useAssignments(courseId);
  const quizzesQuery = useQuizzes(courseId);
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [deadline, setDeadline] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [quizTitle, setQuizTitle] = useState("");
  const [quizQuestion, setQuizQuestion] = useState("");
  const [quizOptions, setQuizOptions] = useState("Option A, Option B, Option C");
  const [correctAnswer, setCorrectAnswer] = useState("0");

  const course = coursesQuery.data?.find((item) => item.id === courseId);
  const assignments = assignmentsQuery.data ?? [];
  const quizzes = quizzesQuery.data ?? [];
  const isOwner = Boolean(
    user && course && user.role === "teacher" && course.teacherId === user.id,
  );
  const enrolled = course ? isUserEnrolled(course, user) : false;

  const enrollment = useMutation({
    mutationFn: () =>
      apiRequest(`/courses/${courseId}/${enrolled ? "unenroll" : "enroll"}`, {
        method: "POST",
        token,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });

  const createAssignment = useMutation({
    mutationFn: () =>
      apiRequest("/assignments/create", {
        method: "POST",
        token,
        body: {
          title: assignmentTitle,
          description: assignmentDescription,
          deadline,
          course: courseId,
        },
      }),
    onSuccess: async () => {
      setAssignmentTitle("");
      setAssignmentDescription("");
      await queryClient.invalidateQueries({ queryKey: ["assignments", courseId] });
      await queryClient.invalidateQueries({ queryKey: ["assignments", "all"] });
    },
  });

  const createQuiz = useMutation({
    mutationFn: () =>
      apiRequest("/quizzes/create", {
        method: "POST",
        token,
        body: {
          title: quizTitle,
          course: courseId,
          questions: [
            {
              question: quizQuestion,
              options: quizOptions
                .split(",")
                .map((option) => option.trim())
                .filter(Boolean),
              correctAnswer: Number(correctAnswer),
            },
          ],
        },
      }),
    onSuccess: async () => {
      setQuizTitle("");
      setQuizQuestion("");
      setQuizOptions("Option A, Option B, Option C");
      setCorrectAnswer("0");
      await queryClient.invalidateQueries({ queryKey: ["quizzes", courseId] });
      await queryClient.invalidateQueries({ queryKey: ["quizzes", "all"] });
    },
  });

  if (!ready || coursesQuery.isLoading)
    return <div className="p-8 text-sm text-muted-foreground">Loading course...</div>;

  if (!user) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">Sign in to view this course.</p>
        <Link to="/login" className="mt-3 inline-block text-primary hover:underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">Course not found.</p>
        <Link to="/courses" className="mt-3 inline-block text-primary hover:underline">
          Back to courses
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 md:px-8">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>

      <div
        className={`mt-6 overflow-hidden rounded-3xl bg-gradient-to-br ${course.color} p-8 md:p-12`}
      >
        <div className="max-w-3xl text-white">
          <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest backdrop-blur">
            {course.category}
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">
            {course.title}
          </h1>
          <p className="mt-3 text-white/90 md:text-lg">{course.description}</p>
          <div className="mt-6 flex flex-wrap gap-5 text-sm">
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              {course.lessons} lessons
            </span>
            <span className="inline-flex items-center gap-2">
              <UsersIcon className="h-4 w-4" />
              {course.studentIds.length} students
            </span>
            <span className="inline-flex items-center gap-2">
              <Award className="h-4 w-4" />
              Taught by {course.teacher?.name ?? "Instructor"}
            </span>
          </div>
          {user.role === "student" && (
            <button
              disabled={enrollment.isPending}
              onClick={() => enrollment.mutate()}
              className="mt-6 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-white/90 disabled:opacity-60"
            >
              {enrolled ? "Unenroll" : "Enroll in course"}
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold">Your progress</h3>
            <p className="text-sm text-muted-foreground">
              Current progress estimate for this course.
            </p>
          </div>
          <div className="font-display text-3xl font-bold text-primary">{course.progress}%</div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-primary-glow"
            style={{ width: `${course.progress}%` }}
          />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
                <ClipboardList className="h-5 w-5 text-primary" /> Assignments
              </h2>
            </div>

            {isOwner && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  createAssignment.mutate();
                }}
                className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <input
                    value={assignmentTitle}
                    onChange={(event) => setAssignmentTitle(event.target.value)}
                    required
                    placeholder="Assignment title"
                    className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
                  />
                  <input
                    type="date"
                    value={deadline}
                    onChange={(event) => setDeadline(event.target.value)}
                    required
                    className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
                  />
                </div>
                <textarea
                  value={assignmentDescription}
                  onChange={(event) => setAssignmentDescription(event.target.value)}
                  required
                  placeholder="Assignment description"
                  className="min-h-24 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary"
                />
                {createAssignment.error && (
                  <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                    {(createAssignment.error as Error).message}
                  </p>
                )}
                <button
                  disabled={createAssignment.isPending}
                  className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {createAssignment.isPending ? "Creating..." : "Create assignment"}
                </button>
              </form>
            )}

            <div className="space-y-3">
              {assignmentsQuery.isLoading && (
                <p className="text-sm text-muted-foreground">Loading assignments...</p>
              )}
              {assignments.length === 0 && !assignmentsQuery.isLoading && (
                <p className="text-sm text-muted-foreground">No assignments yet.</p>
              )}
              {assignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="rounded-xl border border-border bg-card p-5 transition hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h4 className="font-semibold">{assignment.title}</h4>
                      <p className="mt-1 text-sm text-muted-foreground">{assignment.description}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Due{" "}
                          {new Date(assignment.deadline).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <span>{assignment.points} pts</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold">
              <Brain className="h-5 w-5 text-primary" /> Quizzes
            </h2>

            {isOwner && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  createQuiz.mutate();
                }}
                className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <input
                    value={quizTitle}
                    onChange={(event) => setQuizTitle(event.target.value)}
                    required
                    placeholder="Quiz title"
                    className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
                  />
                  <input
                    value={quizQuestion}
                    onChange={(event) => setQuizQuestion(event.target.value)}
                    required
                    placeholder="First question"
                    className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-[1fr_160px]">
                  <input
                    value={quizOptions}
                    onChange={(event) => setQuizOptions(event.target.value)}
                    required
                    placeholder="Comma-separated options"
                    className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
                  />
                  <input
                    type="number"
                    min="0"
                    value={correctAnswer}
                    onChange={(event) => setCorrectAnswer(event.target.value)}
                    required
                    placeholder="Correct index"
                    className="h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
                  />
                </div>
                {createQuiz.error && (
                  <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                    {(createQuiz.error as Error).message}
                  </p>
                )}
                <button
                  disabled={createQuiz.isPending}
                  className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {createQuiz.isPending ? "Creating..." : "Create quiz"}
                </button>
              </form>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {quizzesQuery.isLoading && (
                <p className="text-sm text-muted-foreground">Loading quizzes...</p>
              )}
              {quizzes.length === 0 && !quizzesQuery.isLoading && (
                <p className="text-sm text-muted-foreground">No quizzes available.</p>
              )}
              {quizzes.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  course={course}
                  teacher={course.teacher ?? undefined}
                />
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Instructor
            </h3>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-glow font-bold text-primary-foreground">
                {(course.teacher?.name ?? "I").charAt(0)}
              </div>
              <div>
                <p className="font-medium">{course.teacher?.name ?? "Instructor"}</p>
                <p className="text-xs text-muted-foreground">{course.teacher?.email}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Enrolled students
            </h3>
            <div className="mt-3 space-y-2">
              {course.students.length === 0 && (
                <p className="text-sm text-muted-foreground">No students enrolled yet.</p>
              )}
              {course.students.map((student) => (
                <div key={student.id} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    {student.name.charAt(0)}
                  </div>
                  <span className="text-sm">{student.name}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
