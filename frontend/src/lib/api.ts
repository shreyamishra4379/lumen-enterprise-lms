export type Role = "super_admin" | "admin" | "teacher" | "student" | "pending";
export type UserStatus = "active" | "pending" | "suspended";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  organizationId: string | null;
};

export type Course = {
  id: string;
  title: string;
  description: string;
  teacherId: string;
  teacher: User | null;
  students: User[];
  studentIds: string[];
  category: string;
  color: string;
  lessons: number;
  progress: number;
};

export type Assignment = {
  id: string;
  title: string;
  description: string;
  courseId: string;
  courseTitle: string;
  teacherId: string;
  deadline: string;
  points: number;
  submitted: boolean;
};

export type QuizQuestion = {
  id?: string;
  question: string;
  options: string[];
  correctAnswer: number;
};

export type Quiz = {
  id: string;
  title: string;
  courseId: string;
  courseTitle: string;
  createdBy: string;
  questions: QuizQuestion[];
  duration: number;
};

type ApiRecord = Record<string, unknown>;
type EntityLike = unknown;

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string | null;
};

export const API_BASE_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:5000/api"
).replace(/\/$/, "");

const courseColors = [
  "from-violet-500 to-indigo-600",
  "from-amber-400 to-orange-600",
  "from-emerald-400 to-teal-600",
  "from-pink-400 to-rose-600",
  "from-sky-400 to-blue-600",
  "from-fuchsia-400 to-purple-600",
  "from-lime-400 to-emerald-600",
  "from-cyan-400 to-blue-600",
];

export const courseCategories = [
  "All",
  "Computer Science",
  "Mathematics",
  "Engineering",
  "Psychology",
  "Humanities",
  "General",
];

// Called by auth.tsx to handle automatic logout on token expiry
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body:
      options.body === undefined
        ? undefined
        : options.body instanceof FormData
          ? options.body
          : JSON.stringify(options.body),
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    // Auto-logout when the token is expired or invalid
    if (response.status === 401 && onUnauthorized) {
      onUnauthorized();
    }

    const message =
      typeof payload === "object" && payload && "message" in payload
        ? String((payload as { message: unknown }).message)
        : typeof payload === "object" && payload && "error" in payload
          ? String((payload as { error: unknown }).error)
          : "Request failed";
    throw new Error(message);
  }

  return payload as T;
}

export function entityId(value: EntityLike): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (!isRecord(value)) return "";
  const id = value._id ?? value.id;
  return typeof id === "string" ? id : "";
}

export function normalizeUser(input: unknown): User {
  const record = asRecord(input);
  const rawRole = stringField(record, "role", "pending");
  const validRoles: Role[] = ["super_admin", "admin", "teacher", "student", "pending"];
  const role = validRoles.includes(rawRole as Role) ? (rawRole as Role) : "pending";
  const rawStatus = stringField(record, "status", "pending");
  const validStatuses: UserStatus[] = ["active", "pending", "suspended"];
  const status = validStatuses.includes(rawStatus as UserStatus) ? (rawStatus as UserStatus) : "pending";
  const orgId = record.organizationId;

  return {
    id: entityId(input),
    name: stringField(record, "name", "Unknown user"),
    email: stringField(record, "email", ""),
    role,
    status,
    organizationId: typeof orgId === "string" ? orgId : null,
  };
}

export function normalizeCourse(input: unknown, index = 0): Course {
  const record = asRecord(input);
  const teacherValue = record.teacher;
  const teacher = isRecord(teacherValue) ? normalizeUser(teacherValue) : null;
  const rawStudents = Array.isArray(record.students) ? record.students : [];
  const students = rawStudents.filter(isRecord).map(normalizeUser);
  const studentIds = rawStudents.map(entityId).filter(Boolean);
  const title = stringField(record, "title", "Untitled course");
  const description = stringField(record, "description", "");

  return {
    id: entityId(input),
    title,
    description,
    teacherId: entityId(teacherValue),
    teacher,
    students,
    studentIds,
    category: stringField(record, "category", deriveCategory(`${title} ${description}`)),
    color: stringField(record, "color", courseColors[index % courseColors.length]),
    lessons: numberField(record, "lessons", Math.max(8, 12 + ((index * 4) % 24))),
    progress: numberField(record, "progress", Math.min(95, 18 + ((index * 17) % 70))),
  };
}

export function normalizeAssignment(input: unknown): Assignment {
  const record = asRecord(input);
  const courseRecord = asRecord(record.course);

  return {
    id: entityId(input),
    title: stringField(record, "title", "Untitled assignment"),
    description: stringField(record, "description", ""),
    courseId: entityId(record.course),
    courseTitle: stringField(courseRecord, "title", "Course"),
    teacherId: entityId(record.teacher),
    deadline: stringField(record, "deadline", new Date().toISOString()),
    points: numberField(record, "points", 100),
    submitted: Boolean(record.submitted),
  };
}

export function normalizeQuiz(input: unknown): Quiz {
  const record = asRecord(input);
  const courseRecord = asRecord(record.course);
  const rawQuestions = Array.isArray(record.questions) ? record.questions : [];

  return {
    id: entityId(input),
    title: stringField(record, "title", "Untitled quiz"),
    courseId: entityId(record.course),
    courseTitle: stringField(courseRecord, "title", "Course"),
    createdBy: entityId(record.createdBy),
    questions: rawQuestions.map((questionInput) => {
      const question = asRecord(questionInput);
      return {
        id: entityId(questionInput),
        question: stringField(question, "question", ""),
        options: Array.isArray(question.options) ? question.options.map(String) : [],
        correctAnswer: numberField(question, "correctAnswer", 0),
      };
    }),
    duration: numberField(record, "duration", Math.max(10, rawQuestions.length * 5 || 10)),
  };
}

export function isUserEnrolled(course: Course, user: User | null): boolean {
  return Boolean(user && course.studentIds.includes(user.id));
}

function deriveCategory(text: string): string {
  const value = text.toLowerCase();
  if (/(machine|data|algorithm|programming|computer|neural|software)/.test(value))
    return "Computer Science";
  if (/(math|algebra|calculus|matrix|statistics)/.test(value)) return "Mathematics";
  if (/(web|react|engineering|systems|network)/.test(value)) return "Engineering";
  if (/(psychology|memory|cognitive|behavior)/.test(value)) return "Psychology";
  if (/(writing|history|literature|humanities|story)/.test(value)) return "Humanities";
  return "General";
}

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null;
}

function asRecord(value: unknown): ApiRecord {
  return isRecord(value) ? value : {};
}

function stringField(record: ApiRecord, key: string, fallback: string): string {
  const value = record[key];
  return typeof value === "string" ? value : fallback;
}

function numberField(record: ApiRecord, key: string, fallback: number): number {
  const value = record[key];
  return typeof value === "number" ? value : fallback;
}
