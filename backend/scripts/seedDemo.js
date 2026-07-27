/**
 * seedDemo.js — seeds the database with realistic demo data.
 * Safe to re-run: upserts on email/code so duplicates are skipped.
 *
 * Usage:  node scripts/seedDemo.js
 *         npm run seed
 */
require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectDB    = require("../config/db");
const Organization = require("../models/Organization");
const Department   = require("../models/Department");
const User         = require("../models/User");
const Course       = require("../models/Course");
const Assignment   = require("../models/Assignment");
const Quiz         = require("../models/quizModel");
const QuizSubmission = require("../models/QuizSubmission");

const PASSWORD = "Password123!";

async function seed() {
  await connectDB();
  const hash = await bcrypt.hash(PASSWORD, 10);

  // ── 1. Organization ────────────────────────────────────────────────────────
  const org = await Organization.findOneAndUpdate(
    { code: "LUMEN" },
    {
      name:        "Lumen University",
      code:        "LUMEN",
      description: "Demo organization for the LMS platform",
      domain:      "lms.edu",
      logo:        null,
      status:      "active",
      settings: {
        themeColor:      "#4F46E5",
        language:        "en",
        timezone:        "UTC",
        academicYear:    "2025-2026",
        currentSemester: "Fall 2025"
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`Org: ${org.name} (${org.code})`);

  // ── 2. Departments ─────────────────────────────────────────────────────────
  const deptDefs = [
    { code: "CS",   name: "Computer Science", description: "CS and software engineering courses" },
    { code: "MATH", name: "Mathematics",       description: "Pure and applied mathematics" },
    { code: "ENG",  name: "Engineering",       description: "Software and systems engineering" }
  ];

  const depts = {};
  for (const d of deptDefs) {
    depts[d.code] = await Department.findOneAndUpdate(
      { organizationId: org._id, code: d.code },
      { ...d, organizationId: org._id, status: "active" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`Departments: ${Object.keys(depts).join(", ")}`);

  // ── 3. Users ───────────────────────────────────────────────────────────────
  const userDefs = [
    { key: "superadmin", name: "Super Admin",       email: "superadmin@lms.edu", role: "super_admin", orgId: null },
    { key: "admin",      name: "Org Admin",          email: "admin@lms.edu",      role: "admin",       orgId: org._id },
    { key: "elena",      name: "Dr. Elena Ruiz",     email: "elena@lms.edu",      role: "teacher",     orgId: org._id },
    { key: "marcus",     name: "Prof. Marcus Chen",   email: "marcus@lms.edu",     role: "teacher",     orgId: org._id },
    { key: "amara",      name: "Dr. Amara Okafor",   email: "amara@lms.edu",      role: "teacher",     orgId: org._id },
    { key: "liam",       name: "Liam Patel",         email: "liam@lms.edu",       role: "student",     orgId: org._id },
    { key: "sofia",      name: "Sofia Nakamura",     email: "sofia@lms.edu",      role: "student",     orgId: org._id },
    { key: "noah",       name: "Noah Williams",      email: "noah@lms.edu",       role: "student",     orgId: org._id },
    { key: "aisha",      name: "Aisha Hassan",       email: "aisha@lms.edu",      role: "student",     orgId: org._id }
  ];

  const users = {};
  for (const u of userDefs) {
    users[u.key] = await User.findOneAndUpdate(
      { email: u.email },
      {
        name: u.name, email: u.email, role: u.role,
        status: "active", password: hash,
        organizationId: u.orgId
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`Users: ${Object.keys(users).length} upserted`);

  // Assign HoD to departments now that users exist
  await Department.updateOne({ _id: depts["CS"]._id },   { hod: users.elena._id });
  await Department.updateOne({ _id: depts["MATH"]._id }, { hod: users.marcus._id });
  await Department.updateOne({ _id: depts["ENG"]._id },  { hod: users.amara._id });

  // ── 4. Courses ─────────────────────────────────────────────────────────────
  const courseDefs = [
    {
      key: "ml", dept: "CS",
      title: "Advanced Machine Learning",
      description: "Deep dive into neural networks, transformers, and modern ML architectures with hands-on projects.",
      teacher: "elena", students: ["liam","sofia","noah"],
      category: "Computer Science", color: "from-violet-500 to-indigo-600", lessons: 24, progress: 68
    },
    {
      key: "algebra", dept: "MATH",
      title: "Linear Algebra & Applications",
      description: "Vectors, matrices, eigenvalues and their applications in data science and engineering.",
      teacher: "marcus", students: ["liam","sofia","aisha"],
      category: "Mathematics", color: "from-amber-400 to-orange-600", lessons: 18, progress: 42
    },
    {
      key: "web", dept: "ENG",
      title: "Modern Web Development",
      description: "Build production-grade web apps with React, TypeScript, APIs, and server-side rendering.",
      teacher: "amara", students: ["sofia","noah","aisha"],
      category: "Engineering", color: "from-emerald-400 to-teal-600", lessons: 32, progress: 85
    },
    {
      key: "dsa", dept: "CS",
      title: "Data Structures & Algorithms",
      description: "Master fundamental algorithms, complexity analysis, and problem-solving patterns.",
      teacher: "marcus", students: ["liam","sofia","noah","aisha"],
      category: "Computer Science", color: "from-sky-400 to-blue-600", lessons: 28, progress: 56
    }
  ];

  // Clean up existing demo courses and their child records
  const titles = courseDefs.map(c => c.title);
  const existingCourses = await Course.find({ title: { $in: titles } }).select("_id");
  const existingIds = existingCourses.map(c => c._id);
  if (existingIds.length > 0) {
    await Assignment.deleteMany({ course: { $in: existingIds } });
    const quizIds = await Quiz.find({ course: { $in: existingIds } }).distinct("_id");
    await QuizSubmission.deleteMany({ quiz: { $in: quizIds } });
    await Quiz.deleteMany({ course: { $in: existingIds } });
    await Course.deleteMany({ _id: { $in: existingIds } });
  }

  const courses = {};
  for (const c of courseDefs) {
    courses[c.key] = await Course.create({
      title:          c.title,
      description:    c.description,
      category:       c.category,
      color:          c.color,
      lessons:        c.lessons,
      progress:       c.progress,
      status:         "active",
      teacher:        users[c.teacher]._id,
      students:       c.students.map(k => users[k]._id),
      organizationId: org._id,
      departmentId:   depts[c.dept]._id
    });
  }
  console.log(`Courses: ${Object.keys(courses).length} created`);

  // ── 5. Assignments ─────────────────────────────────────────────────────────
  const assignmentDefs = [
    {
      title: "Build a CNN from scratch",
      description: "Implement a convolutional neural network using only NumPy and train it on MNIST.",
      course: "ml", teacher: "elena", deadline: "2026-08-20", points: 100
    },
    {
      title: "Eigenvalue Decomposition Problem Set",
      description: "Solve 12 problems on eigenvectors and diagonalization.",
      course: "algebra", teacher: "marcus", deadline: "2026-08-25", points: 50
    },
    {
      title: "Full-stack Todo App",
      description: "Build a todo app with auth, database persistence, and protected API routes.",
      course: "web", teacher: "amara", deadline: "2026-09-05", points: 150
    },
    {
      title: "Graph Algorithms Challenge",
      description: "Implement Dijkstra, A*, and BFS with performance comparisons.",
      course: "dsa", teacher: "marcus", deadline: "2026-09-12", points: 100
    }
  ];

  for (const a of assignmentDefs) {
    await Assignment.create({
      title: a.title, description: a.description,
      course:   courses[a.course]._id,
      teacher:  users[a.teacher]._id,
      deadline: a.deadline,
      points:   a.points
    });
  }
  console.log(`Assignments: ${assignmentDefs.length} created`);

  // ── 6. Quizzes ─────────────────────────────────────────────────────────────
  const quizDefs = [
    {
      title: "Neural Network Fundamentals", course: "ml", createdBy: "elena", duration: 30,
      questions: [
        { question: "What does ReLU stand for?", options: ["Rectified Linear Unit","Recurrent Linear Unit","Regularized Logic Unit","Real Linear Unit"], correctAnswer: 0 },
        { question: "Which optimizer adapts the learning rate per parameter?", options: ["SGD","Adam","Momentum","Vanilla GD"], correctAnswer: 1 }
      ]
    },
    {
      title: "Matrix Operations Quiz", course: "algebra", createdBy: "marcus", duration: 20,
      questions: [
        { question: "Determinant of the identity matrix is?", options: ["0","1","n","Undefined"], correctAnswer: 1 },
        { question: "Rank of a 3×3 zero matrix?", options: ["0","1","2","3"], correctAnswer: 0 }
      ]
    },
    {
      title: "React Hooks Deep Dive", course: "web", createdBy: "amara", duration: 25,
      questions: [
        { question: "useEffect runs after which phase?", options: ["Render","State change","Mount only","Render commit"], correctAnswer: 3 },
        { question: "Which hook memoizes a value?", options: ["useMemo","useCallback","useRef","useState"], correctAnswer: 0 }
      ]
    }
  ];

  for (const q of quizDefs) {
    await Quiz.create({
      title:     q.title,
      course:    courses[q.course]._id,
      createdBy: users[q.createdBy]._id,
      duration:  q.duration,
      questions: q.questions
    });
  }
  console.log(`Quizzes: ${quizDefs.length} created`);

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ✅  Demo data seeded successfully
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Organization : Lumen University
  Org Code     : LUMEN
  Domain       : lms.edu
  Password     : ${PASSWORD}  (all accounts)

  Accounts
  ─────────────────────────────────────────
  Super Admin  superadmin@lms.edu
  Org Admin    admin@lms.edu
  Teachers     elena@lms.edu
               marcus@lms.edu
               amara@lms.edu
  Students     liam@lms.edu
               sofia@lms.edu
               noah@lms.edu
               aisha@lms.edu
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

  process.exit(0);
}

seed().catch(err => { console.error(err.message); process.exit(1); });
