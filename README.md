# Lumen LMS — Multi-Tenant Enterprise Edition

A production-ready Learning Management System built with Node.js, Express, MongoDB, React, TypeScript, and TailwindCSS.

---

## Quick Start

```bash
# 1. Backend
cd backend
cp .env.example .env          # fill in MONGO_URI and JWT_SECRET
npm install
node scripts/seedDemo.js      # seed demo data
npm start                     # http://localhost:5000

# 2. Frontend
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                   # http://localhost:8080
```

---

## Demo Accounts (after seeding)

| Role        | Email                  | Password      |
|-------------|------------------------|---------------|
| Super Admin | superadmin@lms.edu     | Password123!  |
| Org Admin   | admin@lms.edu          | Password123!  |
| Teacher     | elena@lms.edu          | Password123!  |
| Teacher     | marcus@lms.edu         | Password123!  |
| Student     | liam@lms.edu           | Password123!  |
| Student     | sofia@lms.edu          | Password123!  |

Organization Code: **LUMEN**

---

## Architecture

```
backend/
  config/          db.js
  controllers/     auth, admin, course, assignment, quiz, user, department
  middleware/       authMiddleware.js   — JWT protect + authorizeRoles
                   orgScope.js         — reusable org-scoping helpers
  models/          Organization, Department, User, Course,
                   Assignment, AssignmentSubmission, Quiz, QuizSubmission
  routes/          auth, admin, user, course, assignment, quiz, department
  scripts/         seedDemo.js, migratePhase2.js, migrateStudents.js

frontend/
  src/
    lib/           api.ts, auth.tsx, lms-data.ts, route-guard.ts
    routes/        login, index, courses, assignments, quizzes, students
    components/    app-sidebar, quiz-card, ui/*
```

---

## Data Model

### Organization
```
name, code (unique), logo, domain, description
status: active | suspended | trial | archived
settings: { themeColor, language, timezone, academicYear, currentSemester }
timestamps
```

### Department
```
organizationId → Organization
name, code (unique within org), description
hod → User
status: active | suspended | archived
timestamps
```

### User
```
name, email (unique), password (bcrypt)
role:   super_admin | admin | teacher | student | pending
status: active | pending | suspended | archived  ← archived = soft-deleted
organizationId → Organization  (null for super_admin)
timestamps
```

### Course
```
title, description, category, color, lessons, progress
teacher → User
students: [User]
organizationId → Organization
departmentId → Department  (optional, null = no department assigned)
status: active | archived  ← archived = soft-deleted
timestamps
```

---

## API Reference

### Auth  `/api/auth`
| Method | Path        | Auth | Description                        |
|--------|-------------|------|------------------------------------|
| POST   | /register   | —    | Register (pending, no role choice) |
| POST   | /login      | —    | Login → JWT token                  |
| GET    | /me         | ✓    | Current user profile               |

### Admin  `/api/admin`  *(admin + super_admin)*
| Method | Path                        | Description                   |
|--------|-----------------------------|-------------------------------|
| GET    | /stats                      | User counts by status/role    |
| GET    | /users                      | List org users                |
| GET    | /users/pending              | List pending approval users   |
| POST   | /users                      | Create user directly          |
| POST   | /users/:id/approve          | Approve + assign role         |
| POST   | /users/:id/suspend          | Suspend user                  |
| POST   | /users/:id/activate         | Re-activate user              |
| PUT    | /users/:id/role             | Change role                   |
| DELETE | /users/:id                  | **Soft-delete** (→ archived)  |
| GET    | /organizations              | *(super_admin)* List all orgs |
| POST   | /organizations              | *(super_admin)* Create org    |
| PUT    | /organizations/:id          | *(super_admin)* Update org    |
| DELETE | /organizations/:id          | *(super_admin)* Archive org   |

### Departments  `/api/departments`
| Method | Path   | Auth                 | Description           |
|--------|--------|----------------------|-----------------------|
| GET    | /      | ✓ any active         | List org departments  |
| GET    | /:id   | ✓ any active         | Get department        |
| POST   | /      | admin, super_admin   | Create department     |
| PUT    | /:id   | admin, super_admin   | Update department     |
| DELETE | /:id   | admin, super_admin   | **Soft-delete**       |

### Courses  `/api/courses`  *(existing, unchanged routes)*

POST /create now accepts optional `departmentId`.
DELETE /:id now **soft-deletes** (status → archived) instead of hard-deleting.

### Assignments `/api/assignments` — unchanged routes
### Quizzes `/api/quizzes` — unchanged routes
### Users `/api/users` — unchanged route, now org-scoped

---

## Registration Flow

```
User submits: name, email, password, organizationCode (optional)
                    │
         ┌──────────▼──────────┐
         │  Code provided?     │
         └────┬──────────┬─────┘
           YES│       NO │
              ▼          ▼
       Find org      Find org by
       by code       email domain
              │          │
              └────┬─────┘
                   │ Not found?
                   ▼
           Return 400 "Organization not found.
           Please provide your organization code."
                   │ Found
                   ▼
       Create User: role=pending, status=pending
                   │
                   ▼
       Admin approves via POST /api/admin/users/:id/approve
       → sets role + status=active
       → user can now log in
```

---

## Soft Delete

Nothing is ever permanently removed from the database.

| Entity       | "Delete" action         | Hidden from listings via         |
|--------------|-------------------------|----------------------------------|
| User         | status → `archived`     | `softDeleteFilter` in orgScope   |
| Course       | status → `archived`     | `softDeleteFilter` in orgScope   |
| Department   | status → `archived`     | `softDeleteFilter` in orgScope   |
| Organization | status → `archived`     | Excluded in `listOrganizations`  |

To **permanently** purge an archived record, a super_admin can delete it directly in MongoDB. No API endpoint exists for permanent deletion by design.

---

## orgScope Helper  `middleware/orgScope.js`

Centralises the repeated org-scoping pattern. Import in any controller:

```js
const { orgQuery, orgId, assertSameOrg, softDeleteFilter } = require("../middleware/orgScope");

// Scope a find() to the caller's org
Course.find({ ...orgQuery(req), ...softDeleteFilter })

// Stamp new documents with the caller's orgId
Course.create({ ..., organizationId: orgId(req) })

// Guard cross-org access
if (!assertSameOrg(req, course.organizationId)) {
  return res.status(403).json({ message: "Cross-organization access denied" });
}
```

`super_admin` automatically bypasses org scoping (`orgQuery` returns `{}`).

---

## Migration Steps (existing databases)

If you have existing data from Phase 1, run migrations before starting the server:

```bash
# 1. Merge legacy Student collection into Users (if it exists)
node scripts/migrateStudents.js

# 2. Backfill Phase 2 fields on all collections
node scripts/migratePhase2.js

# 3. Start the server
npm start
```

`migratePhase2.js` handles:
- Users missing `status` → backfilled to `active` or `pending`
- Courses missing `organizationId` → derived from teacher's org
- Courses missing `status` → set to `active`
- Organizations with old boolean `isActive` → converted to `status` string
- Organizations missing `settings` sub-doc → default values inserted

---

## Testing Checklist

### Registration & Login
- [ ] Register with a valid org code → account created as pending
- [ ] Register with an `@lms.edu` email (domain match, no code) → auto-assigned to Lumen org
- [ ] Register with no code and unknown domain → 400 "Organization not found"
- [ ] Login with pending account → 403 with clear message
- [ ] Login with suspended account → 403 with clear message
- [ ] Login with archived (soft-deleted) account → 403 (pending status)
- [ ] Login with valid credentials → receives JWT with role + orgId
- [ ] Suspended org: user login → 403 org suspended message

### Admin — User Management
- [ ] Admin: `GET /api/admin/users` → only users in same org
- [ ] Admin: `GET /api/admin/users/pending` → only pending users in same org
- [ ] Admin: approve user → role assigned, status → active, can now login
- [ ] Admin: suspend user → status → suspended, login blocked
- [ ] Admin: activate user → status → active
- [ ] Admin: delete user → status → archived (not removed from DB), excluded from listings
- [ ] Admin: cannot touch users from a different org → 403
- [ ] Super admin: sees users across all orgs

### Department Management
- [ ] `GET /api/departments` → only active departments in caller's org
- [ ] `POST /api/departments` (admin) → create with unique code per org
- [ ] Two orgs can both have `code: "CS"` without conflict
- [ ] `PUT /api/departments/:id` → update name/hod/status
- [ ] `DELETE /api/departments/:id` → status → archived, excluded from GET
- [ ] Non-admin trying to create department → 403

### Course Management
- [ ] `GET /api/courses` → only active courses in caller's org
- [ ] `POST /api/courses/create` with `departmentId` → course linked to department
- [ ] `POST /api/courses/create` without `departmentId` → course created, departmentId=null
- [ ] `DELETE /api/courses/:id` → status → archived, no longer visible
- [ ] Teacher from org A cannot see/modify courses from org B
- [ ] Super admin sees courses from all orgs

### Organization Settings
- [ ] `POST /api/admin/organizations` with `settings` object → stored correctly
- [ ] `PUT /api/admin/organizations/:id` with partial `settings` → only provided fields updated, others preserved
- [ ] `DELETE /api/admin/organizations/:id` → status → archived

### Soft Delete integrity
- [ ] Archived user excluded from `GET /api/users`
- [ ] Archived user excluded from `GET /api/admin/users`
- [ ] Archived course excluded from `GET /api/courses`
- [ ] Archived department excluded from `GET /api/departments`
- [ ] Archived records still present in MongoDB (verify with Compass/Atlas)

### orgScope helper
- [ ] Teacher (with orgId) gets only their org's courses
- [ ] Super admin (orgId=null) gets courses from all orgs
- [ ] Cross-org access on a specific resource returns 403

---

## Files Modified in Phase 2

| File | What changed |
|------|-------------|
| `models/Organization.js` | Added `settings` sub-doc; extended `status` with `"archived"` |
| `models/User.js` | Added `"archived"` to `status` enum |
| `models/Course.js` | Added `departmentId` (optional ref); added `status` for soft-delete; updated indexes |
| `models/Department.js` | **New file** — Department model |
| `middleware/orgScope.js` | **New file** — `orgQuery`, `orgId`, `assertSameOrg`, `softDeleteFilter` helpers |
| `controllers/authController.js` | Registration: code → domain → 400 logic; org status check includes "trial" |
| `controllers/adminController.js` | Uses `orgScope` helpers; soft-delete on users; `archiveOrganization`; `settings` merge on update |
| `controllers/courseController.js` | Uses `orgScope` helpers; soft-delete; `departmentId` support; `POPULATE` includes department |
| `controllers/userController.js` | Uses `orgScope` helpers; excludes archived users |
| `controllers/departmentController.js` | **New file** — CRUD + soft-delete for departments |
| `routes/adminRoutes.js` | Added `DELETE /organizations/:id` → `archiveOrganization` |
| `routes/departmentRoutes.js` | **New file** — department routes |
| `server.js` | Mounted `/api/departments` |
| `scripts/seedDemo.js` | Seeds departments, links courses to departments, uses new org schema |
| `scripts/migratePhase2.js` | **New file** — one-time migration for existing databases |
