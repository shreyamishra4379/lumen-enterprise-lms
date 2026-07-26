# Integrated LMS

This folder combines the AI-generated React UI with the Express/MongoDB backend.

## Structure

- `backend` - Express API, MongoDB models, JWT auth, courses, assignments, quizzes, users.
- `frontend` - Vite/TanStack React app connected to the backend API.

## Setup

1. Install backend dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Configure backend environment:

   ```bash
   copy .env.example .env
   ```

   Update `MONGO_URI` and `JWT_SECRET` if needed.

3. Seed demo data:

   ```bash
   npm run seed
   ```

4. Start backend:

   ```bash
   npm run dev
   ```

   The dev script uses Node's built-in file watcher, so you do not need a global `nodemon` install.

5. Install frontend dependencies:

   ```bash
   cd ../frontend
   npm install
   ```

6. Configure frontend environment:

   ```bash
   copy .env.example .env
   ```

7. Start frontend:

   ```bash
   npm run dev
   ```

Open the frontend dev URL and sign in with:

- Student: `liam@lms.edu`
- Teacher: `elena@lms.edu`
- Password for both: `Password123!`
