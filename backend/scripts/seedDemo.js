const bcrypt = require("bcryptjs");
require("dotenv").config();

const connectDB = require("../config/db");
const Organization = require("../models/Organization");
const User = require("../models/User");
const Course = require("../models/Course");
const Assignment = require("../models/Assignment");
const Quiz = require("../models/quizModel");
const QuizSubmission = require("../models/QuizSubmission");

const password = "Password123!";

async function seed() {
  await connectDB();

  const passwordHash = await bcrypt.hash(password, 10);

  // ── Organization ───────────────────────────────────────────────────────────
  let org = await Organization.findOneAndUpdate(
    { code: "LUMEN" },
    { name: "Lumen University", code: "LUMEN", description: "Demo organization", isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // ── Users ──────────────────────────────────────────────────────────────────
  const demoUsers = [
    { key: "superadmin", name: "Super Admin",      email: "superadmin@lms.edu", role: "super_admin", status: "active", org: null },
    { key: "admin",      name: "Org Admin",         email: "admin@lms.edu",      role: "admin",       status: "active", org: org._id },
    { key: "elena",      name: "Dr. Elena Ruiz",    email: "elena@lms.edu",      role: "teacher",     status: "active", org: org._id },
    { key: "marcus",     name: "Prof. Marcus Chen",  email: "marcus@lms.edu",     role: "teacher",     status: "active", org: org._id },
    { key: "amara",      name: "Dr. Amara Okafor",  email: "amara@lms.edu",      role: "teacher",     status: "active", org: org._id },
    { key: "liam",       name: "Liam Patel",        email: "liam@lms.edu",       role: "student",     status: "active", org: org._id },
    { key: "sofia",      name: "Sofia Nakamura",    email: "sofia@lms.edu",      role: "student",     status: "active", org: org._id },
    { key: "noah",       name: "Noah Williams",     email: "noah@lms.edu",       role: "student",     status: "active", org: org._id },
    { key: "aisha",      name: "Aisha Hassan",      email: "aisha@lms.edu",      role: "student",     status: "active", org: org._id }
  ];

  const users = {};
  for (const u of demoUsers) {
    users[u.key] = await User.findOneAndUpdate(
      { email: u.email },
      { name: u.name, email: u.email, role: u.role, status: u.status, password: passwordHash, organizationId: u.org },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // ── Courses ────────────────────────────────────────────────────────────────
  const demoCourses = [
    { key: "ml",      title: "Advanced Machine Learning",    description: "Deep dive into neural networks, transformers, and modern ML architectures with hands-on projects.", teacher: "elena",  students: ["liam","sofia","noah"],        category: "Computer Science", color: "from-violet-500 to-indigo-600", lessons: 24, progress: 68 },
    { key: "algebra", title: "Linear Algebra & Applications", description: "Vectors, matrices, eigenvalues and their applications in data science and engineering.",           teacher: "marcus", students: ["liam","sofia","aisha"],       category: "Mathematics",      color: "from-amber-400 to-orange-600",  lessons: 18, progress: 42 },
    { key: "web",     title: "Modern Web Development",        description: "Build production-grade web apps with React, TypeScript, APIs, and server-side rendering.",          teacher: "amara",  students: ["sofia","noah","aisha"],       category: "Engineering",      color: "from-emerald-400 to-teal-600",  lessons: 32, progress: 85 },
    { key: "dsa",     title: "Data Structures & Algorithms",  description: "Master fundamental algorithms, complexity analysis, and problem-solving patterns.",                 teacher: "marcus", students: ["liam","sofia","noah","aisha"], category: "Computer Science", color: "from-sky-400 to-blue-600",      lessons: 28, progress: 56 }
  ];

  const demoTitles = demoCourses.map(c => c.title);
  const existing = await Course.find({ title: { $in: demoTitles } }).select("_id");
  const existingIds = existing.map(c => c._id);
  await Assignment.deleteMany({ course: { $in: existingIds } });
  await QuizSubmission.deleteMany({ quiz: { $in: await Quiz.find({ course: { $in: existingIds } }).distinct("_id") } });
  await Quiz.deleteMany({ course: { $in: existingIds } });
  await Course.deleteMany({ _id: { $in: existingIds } });

  const courses = {};
  for (const c of demoCourses) {
    courses[c.key] = await Course.create({
      title: c.title, description: c.description, category: c.category,
      color: c.color, lessons: c.lessons, progress: c.progress,
      teacher: users[c.teacher]._id,
      students: c.students.map(k => users[k]._id),
      organizationId: org._id
    });
  }

  // ── Assignments ────────────────────────────────────────────────────────────
  const demoAssignments = [
    { title: "Build a CNN from scratch",         description: "Implement a convolutional neural network using only NumPy and train it on MNIST.", course: "ml",      teacher: "elena",  deadline: "2026-08-20", points: 100 },
    { title: "Eigenvalue Decomposition Problem Set", description: "Solve 12 problems on eigenvectors and diagonalization.",                      course: "algebra", teacher: "marcus", deadline: "2026-08-25", points: 50  },
    { title: "Full-stack Todo App",              description: "Build a todo app with auth, database persistence, and protected API routes.",      course: "web",     teacher: "amara",  deadline: "2026-09-05", points: 150 },
    { title: "Graph Algorithms Challenge",       description: "Implement Dijkstra, A*, and BFS with performance comparisons.",                   course: "dsa",     teacher: "marcus", deadline: "2026-09-12", points: 100 }
  ];

  for (const a of demoAssignments) {
    await Assignment.create({
      title: a.title, description: a.description,
      course: courses[a.course]._id, teacher: users[a.teacher]._id,
      deadline: a.deadline, points: a.points
    });
  }

  // ── Quizzes ────────────────────────────────────────────────────────────────
  const demoQuizzes = [
    { title: "Neural Network Fundamentals", course: "ml",      createdBy: "elena",  duration: 30, questions: [
      { question: "What does ReLU stand for?", options: ["Rectified Linear Unit","Recurrent Linear Unit","Regularized Logic Unit","Real Linear Unit"], correctAnswer: 0 },
      { question: "Which optimizer adapts learning rate per parameter?", options: ["SGD","Adam","Momentum","Vanilla GD"], correctAnswer: 1 }
    ]},
    { title: "Matrix Operations Quiz",      course: "algebra", createdBy: "marcus", duration: 20, questions: [
      { question: "Determinant of identity matrix is?", options: ["0","1","n","Undefined"], correctAnswer: 1 },
      { question: "Rank of a 3x3 zero matrix?", options: ["0","1","2","3"], correctAnswer: 0 }
    ]},
    { title: "React Hooks Deep Dive",       course: "web",     createdBy: "amara",  duration: 25, questions: [
      { question: "useEffect runs after which phase?", options: ["Render","State change","Mount only","Render commit"], correctAnswer: 3 },
      { question: "Which hook memoizes a value?", options: ["useMemo","useCallback","useRef","useState"], correctAnswer: 0 }
    ]}
  ];

  for (const q of demoQuizzes) {
    await Quiz.create({
      title: q.title, course: courses[q.course]._id,
      createdBy: users[q.createdBy]._id, duration: q.duration, questions: q.questions
    });
  }

  console.log("\n✅ Demo data seeded successfully!");
  console.log(`\n📋 Organization: Lumen University (code: LUMEN)`);
  console.log(`\n🔑 Password for ALL demo users: ${password}\n`);
  console.log("Demo accounts:");
  console.log("  Super Admin : superadmin@lms.edu");
  console.log("  Org Admin   : admin@lms.edu");
  console.log("  Teacher     : elena@lms.edu  | marcus@lms.edu | amara@lms.edu");
  console.log("  Student     : liam@lms.edu   | sofia@lms.edu  | noah@lms.edu  | aisha@lms.edu\n");
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
