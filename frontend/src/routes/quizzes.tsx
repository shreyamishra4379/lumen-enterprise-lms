import { createFileRoute, Link } from "@tanstack/react-router";
import { QuizCard } from "@/components/quiz-card";
import { useAuth } from "@/lib/auth";
import { useCourses, useQuizzes, useUsers } from "@/lib/lms-data";
import { requireAuth } from "@/lib/route-guard";

export const Route = createFileRoute("/quizzes")({
  head: () => ({
    meta: [
      { title: "Quizzes - Lumen LMS" },
      { name: "description", content: "Test your knowledge with course quizzes." },
    ],
  }),
  beforeLoad: requireAuth,
  component: QuizzesPage,
});

function QuizzesPage() {
  const { user, ready } = useAuth();
  const quizzesQuery = useQuizzes();
  const coursesQuery = useCourses();
  const usersQuery = useUsers();

  if (!ready) return <div className="p-8 text-sm text-muted-foreground">Loading...</div>;

  if (!user) {
    return (
      <div className="p-8">
        <h1 className="font-display text-4xl font-bold">Quizzes</h1>
        <p className="mt-2 text-muted-foreground">Sign in to start quizzes.</p>
        <Link
          to="/login"
          className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const quizzes = quizzesQuery.data ?? [];
  const courses = coursesQuery.data ?? [];
  const users = usersQuery.data ?? [];

  return (
    <div className="px-4 py-8 md:px-8">
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight">Quizzes</h1>
        <p className="mt-2 text-muted-foreground">
          Start and submit quizzes against the backend API.
        </p>
      </div>

      {quizzesQuery.isLoading ? (
        <div className="mt-8 text-sm text-muted-foreground">Loading quizzes...</div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => {
            const course = courses.find((item) => item.id === quiz.courseId);
            const teacher =
              users.find((item) => item.id === quiz.createdBy) ?? course?.teacher ?? undefined;
            return <QuizCard key={quiz.id} quiz={quiz} course={course} teacher={teacher} />;
          })}
          {quizzes.length === 0 && (
            <p className="text-sm text-muted-foreground">No quizzes found.</p>
          )}
        </div>
      )}
    </div>
  );
}
