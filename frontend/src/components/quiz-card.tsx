import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Brain, CheckCircle2, Clock, FileQuestion } from "lucide-react";
import { apiRequest, type Course, type Quiz, type User } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type QuizCardProps = {
  quiz: Quiz;
  course?: Course;
  teacher?: User;
};

type QuizResult = {
  message: string;
  score: number;
  totalQuestions: number;
};

export function QuizCard({ quiz, course, teacher }: QuizCardProps) {
  const { token, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<number[]>(() => quiz.questions.map(() => -1));
  const [result, setResult] = useState<QuizResult | null>(null);

  const submitMutation = useMutation({
    mutationFn: () =>
      apiRequest<QuizResult>(`/quizzes/${quiz.id}/submit`, {
        method: "POST",
        token,
        body: { answers },
      }),
    onSuccess: setResult,
  });

  const canSubmit = quiz.questions.length > 0 && answers.every((answer) => answer >= 0);
  const canTakeQuiz = user?.role === "student";

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)]">
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${course?.color ?? "from-primary to-primary-glow"}`}
      />
      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Brain className="h-6 w-6" />
        </div>
        <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {course?.category ?? quiz.courseTitle}
        </span>
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold leading-tight">{quiz.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{course?.title ?? quiz.courseTitle}</p>
      <div className="mt-5 flex items-center gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <FileQuestion className="h-3.5 w-3.5" />
          {quiz.questions.length} Qs
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {quiz.duration} min
        </span>
      </div>
      {teacher && <p className="mt-2 text-[11px] text-muted-foreground">by {teacher.name}</p>}

      {canTakeQuiz ? (
        <button
          onClick={() => setOpen((value) => !value)}
          className="mt-5 block w-full rounded-lg bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          {open ? "Close quiz" : "Start quiz"}
        </button>
      ) : (
        <div className="mt-5 rounded-lg border border-border bg-muted/40 px-3 py-2 text-center text-xs text-muted-foreground">
          Student accounts can submit quizzes.
        </div>
      )}

      {open && (
        <div className="mt-5 space-y-4 border-t border-border pt-5">
          {quiz.questions.map((question, questionIndex) => (
            <div key={question.id ?? question.question} className="rounded-xl bg-muted/40 p-4">
              <p className="text-sm font-semibold">{question.question}</p>
              <div className="mt-3 space-y-2">
                {question.options.map((option, optionIndex) => (
                  <label
                    key={option}
                    className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground"
                  >
                    <input
                      type="radio"
                      name={`${quiz.id}-${questionIndex}`}
                      checked={answers[questionIndex] === optionIndex}
                      onChange={() => {
                        const nextAnswers = [...answers];
                        nextAnswers[questionIndex] = optionIndex;
                        setAnswers(nextAnswers);
                      }}
                    />
                    {option}
                  </label>
                ))}
              </div>
            </div>
          ))}

          {result && (
            <div className="flex items-center gap-2 rounded-xl bg-success/10 p-3 text-sm font-medium text-success">
              <CheckCircle2 className="h-4 w-4" />
              Score: {result.score}/{result.totalQuestions}
            </div>
          )}

          {submitMutation.error && (
            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              {(submitMutation.error as Error).message}
            </p>
          )}

          <button
            disabled={!canSubmit || submitMutation.isPending}
            onClick={() => submitMutation.mutate()}
            className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitMutation.isPending ? "Submitting..." : "Submit answers"}
          </button>
        </div>
      )}
    </div>
  );
}
