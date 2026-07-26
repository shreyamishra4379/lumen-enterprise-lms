export type Role = "student" | "teacher" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  teacherId: string;
  category: string;
  color: string;
  studentIds: string[];
  lessons: number;
  progress?: number;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  courseId: string;
  teacherId: string;
  deadline: string;
  points: number;
  submitted?: boolean;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface Quiz {
  id: string;
  title: string;
  courseId: string;
  createdBy: string;
  questions: QuizQuestion[];
  duration: number;
}

export const users: User[] = [
  { id: "u1", name: "Dr. Elena Ruiz", email: "elena@lms.edu", role: "teacher" },
  { id: "u2", name: "Prof. Marcus Chen", email: "marcus@lms.edu", role: "teacher" },
  { id: "u3", name: "Dr. Amara Okafor", email: "amara@lms.edu", role: "teacher" },
  { id: "u4", name: "Liam Patel", email: "liam@lms.edu", role: "student" },
  { id: "u5", name: "Sofia Nakamura", email: "sofia@lms.edu", role: "student" },
  { id: "u6", name: "Noah Williams", email: "noah@lms.edu", role: "student" },
  { id: "u7", name: "Aisha Hassan", email: "aisha@lms.edu", role: "student" },
  { id: "u8", name: "Admin", email: "admin@lms.edu", role: "admin" },
];

export const courses: Course[] = [
  {
    id: "c1",
    title: "Advanced Machine Learning",
    description:
      "Deep dive into neural networks, transformers, and modern ML architectures with hands-on projects.",
    teacherId: "u1",
    category: "Computer Science",
    color: "from-violet-500 to-indigo-600",
    studentIds: ["u4", "u5", "u6"],
    lessons: 24,
    progress: 68,
  },
  {
    id: "c2",
    title: "Linear Algebra & Applications",
    description:
      "Vectors, matrices, eigenvalues and their applications in data science and engineering.",
    teacherId: "u2",
    category: "Mathematics",
    color: "from-amber-400 to-orange-600",
    studentIds: ["u4", "u5", "u7"],
    lessons: 18,
    progress: 42,
  },
  {
    id: "c3",
    title: "Modern Web Development",
    description:
      "Build production-grade web apps with React, TypeScript, and server-side rendering.",
    teacherId: "u3",
    category: "Engineering",
    color: "from-emerald-400 to-teal-600",
    studentIds: ["u5", "u6", "u7"],
    lessons: 32,
    progress: 85,
  },
  {
    id: "c4",
    title: "Cognitive Psychology",
    description:
      "Explore how the mind processes information, perception, memory, and decision-making.",
    teacherId: "u1",
    category: "Psychology",
    color: "from-pink-400 to-rose-600",
    studentIds: ["u4", "u7"],
    lessons: 16,
    progress: 24,
  },
  {
    id: "c5",
    title: "Data Structures & Algorithms",
    description:
      "Master fundamental algorithms, complexity analysis, and problem-solving patterns.",
    teacherId: "u2",
    category: "Computer Science",
    color: "from-sky-400 to-blue-600",
    studentIds: ["u4", "u5", "u6", "u7"],
    lessons: 28,
    progress: 56,
  },
  {
    id: "c6",
    title: "Creative Writing Workshop",
    description: "Develop your narrative voice through fiction, poetry, and experimental forms.",
    teacherId: "u3",
    category: "Humanities",
    color: "from-fuchsia-400 to-purple-600",
    studentIds: ["u6", "u7"],
    lessons: 12,
    progress: 12,
  },
];

export const assignments: Assignment[] = [
  {
    id: "a1",
    title: "Build a CNN from scratch",
    description: "Implement a convolutional neural network using only NumPy and train it on MNIST.",
    courseId: "c1",
    teacherId: "u1",
    deadline: "2026-06-02",
    points: 100,
    submitted: false,
  },
  {
    id: "a2",
    title: "Eigenvalue Decomposition Problem Set",
    description: "Solve 12 problems on eigenvectors and diagonalization.",
    courseId: "c2",
    teacherId: "u2",
    deadline: "2026-05-28",
    points: 50,
    submitted: true,
  },
  {
    id: "a3",
    title: "Full-stack Todo App",
    description: "Build a todo app with auth, database, and real-time updates.",
    courseId: "c3",
    teacherId: "u3",
    deadline: "2026-06-10",
    points: 150,
    submitted: false,
  },
  {
    id: "a4",
    title: "Memory & Attention Essay",
    description: "Write a 2000-word essay comparing working memory models.",
    courseId: "c4",
    teacherId: "u1",
    deadline: "2026-05-30",
    points: 75,
    submitted: false,
  },
  {
    id: "a5",
    title: "Graph Algorithms Challenge",
    description: "Implement Dijkstra, A*, and BFS with performance comparisons.",
    courseId: "c5",
    teacherId: "u2",
    deadline: "2026-06-05",
    points: 100,
    submitted: false,
  },
  {
    id: "a6",
    title: "Short Story Submission",
    description: "Submit an original short story between 1500–3000 words.",
    courseId: "c6",
    teacherId: "u3",
    deadline: "2026-06-15",
    points: 80,
    submitted: false,
  },
  {
    id: "a7",
    title: "Transformer Architecture Report",
    description: "Analyze attention mechanisms in 3 modern LLMs.",
    courseId: "c1",
    teacherId: "u1",
    deadline: "2026-06-20",
    points: 120,
    submitted: false,
  },
];

export const quizzes: Quiz[] = [
  {
    id: "q1",
    title: "Neural Network Fundamentals",
    courseId: "c1",
    createdBy: "u1",
    duration: 30,
    questions: [
      {
        question: "What does ReLU stand for?",
        options: [
          "Rectified Linear Unit",
          "Recurrent Linear Unit",
          "Regularized Logic Unit",
          "Real Linear Unit",
        ],
        correctAnswer: 0,
      },
      {
        question: "Which optimizer adapts learning rate per parameter?",
        options: ["SGD", "Adam", "Momentum", "Vanilla GD"],
        correctAnswer: 1,
      },
      {
        question: "Dropout primarily helps with?",
        options: ["Speed", "Overfitting", "Memory", "Convergence"],
        correctAnswer: 1,
      },
    ],
  },
  {
    id: "q2",
    title: "Matrix Operations Quiz",
    courseId: "c2",
    createdBy: "u2",
    duration: 20,
    questions: [
      {
        question: "Determinant of identity matrix is?",
        options: ["0", "1", "n", "Undefined"],
        correctAnswer: 1,
      },
      { question: "Rank of a 3x3 zero matrix?", options: ["0", "1", "2", "3"], correctAnswer: 0 },
    ],
  },
  {
    id: "q3",
    title: "React Hooks Deep Dive",
    courseId: "c3",
    createdBy: "u3",
    duration: 25,
    questions: [
      {
        question: "useEffect runs after?",
        options: ["Render", "State change", "Mount only", "Render commit"],
        correctAnswer: 3,
      },
      {
        question: "Which hook memoizes a value?",
        options: ["useMemo", "useCallback", "useRef", "useState"],
        correctAnswer: 0,
      },
      {
        question: "Custom hooks must start with?",
        options: ["use", "with", "on", "do"],
        correctAnswer: 0,
      },
    ],
  },
  {
    id: "q4",
    title: "Algorithm Complexity",
    courseId: "c5",
    createdBy: "u2",
    duration: 15,
    questions: [
      {
        question: "Binary search complexity?",
        options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
        correctAnswer: 1,
      },
      {
        question: "Worst case quicksort?",
        options: ["O(n log n)", "O(n²)", "O(n)", "O(log n)"],
        correctAnswer: 1,
      },
    ],
  },
];

export const currentUser: User = users[3]; // Liam, student

export const getCourse = (id: string) => courses.find((c) => c.id === id);
export const getTeacher = (id: string) => users.find((u) => u.id === id);
export const getCourseAssignments = (id: string) => assignments.filter((a) => a.courseId === id);
export const getCourseQuizzes = (id: string) => quizzes.filter((q) => q.courseId === id);
