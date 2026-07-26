import { useQuery } from "@tanstack/react-query";
import {
  apiRequest,
  normalizeAssignment,
  normalizeCourse,
  normalizeQuiz,
  normalizeUser,
  type Assignment,
  type Course,
  type Quiz,
  type User,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";

type CourseResponse = {
  courses?: unknown[];
};

type AssignmentResponse = {
  assignments?: unknown[];
};

type UsersResponse = {
  users?: unknown[];
};

export function useCourses() {
  const { token, ready } = useAuth();
  return useQuery<Course[]>({
    queryKey: ["courses"],
    enabled: ready && Boolean(token),
    queryFn: async () => {
      const response = await apiRequest<CourseResponse>("/courses", { token });
      return (response.courses ?? []).map(normalizeCourse);
    },
  });
}

export function useAssignments(courseId?: string) {
  const { token, ready } = useAuth();
  return useQuery<Assignment[]>({
    queryKey: ["assignments", courseId ?? "all"],
    enabled: ready && Boolean(token),
    queryFn: async () => {
      const response = await apiRequest<AssignmentResponse>(
        courseId ? `/assignments/course/${courseId}` : "/assignments",
        { token },
      );
      return (response.assignments ?? []).map(normalizeAssignment);
    },
  });
}

export function useQuizzes(courseId?: string) {
  const { token, ready } = useAuth();
  return useQuery<Quiz[]>({
    queryKey: ["quizzes", courseId ?? "all"],
    enabled: ready && Boolean(token),
    queryFn: async () => {
      const response = await apiRequest<unknown[] | { quizzes?: unknown[] }>(
        courseId ? `/quizzes/course/${courseId}` : "/quizzes",
        { token },
      );
      const quizzes = Array.isArray(response) ? response : (response.quizzes ?? []);
      return quizzes.map(normalizeQuiz);
    },
  });
}

export function useUsers() {
  const { token, ready } = useAuth();
  return useQuery<User[]>({
    queryKey: ["users"],
    enabled: ready && Boolean(token),
    queryFn: async () => {
      const response = await apiRequest<UsersResponse>("/users", { token });
      return (response.users ?? []).map(normalizeUser);
    },
  });
}
