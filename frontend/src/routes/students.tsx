import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Mail } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useCourses, useUsers } from "@/lib/lms-data";
import { requireAuth } from "@/lib/route-guard";

export const Route = createFileRoute("/students")({
  head: () => ({
    meta: [
      { title: "People - Lumen LMS" },
      { name: "description", content: "View enrolled students and faculty members." },
    ],
  }),
  beforeLoad: requireAuth,
  component: StudentsPage,
});

function StudentsPage() {
  const { user, ready } = useAuth();
  const usersQuery = useUsers();
  const coursesQuery = useCourses();

  if (!ready) return <div className="p-8 text-sm text-muted-foreground">Loading...</div>;

  if (!user) {
    return (
      <div className="p-8">
        <h1 className="font-display text-4xl font-bold">People</h1>
        <p className="mt-2 text-muted-foreground">Sign in to view the people directory.</p>
        <Link
          to="/login"
          className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const users = usersQuery.data ?? [];
  const courses = coursesQuery.data ?? [];
  const students = users.filter((item) => item.role === "student");
  const teachers = users.filter((item) => item.role === "teacher");

  return (
    <div className="px-4 py-8 md:px-8">
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight">People</h1>
        <p className="mt-2 text-muted-foreground">
          Faculty members and learners from the backend user directory.
        </p>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 font-display text-xl font-semibold">Faculty</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teachers.map((teacher) => {
            const taught = courses.filter((course) => course.teacherId === teacher.id);
            return (
              <div key={teacher.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-glow font-display text-xl font-bold text-primary-foreground">
                    {teacher.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{teacher.name}</h3>
                    <p className="truncate text-xs text-muted-foreground">{teacher.email}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <BookOpen className="h-3.5 w-3.5" />
                  {taught.length} course{taught.length !== 1 ? "s" : ""}
                </div>
              </div>
            );
          })}
          {!usersQuery.isLoading && teachers.length === 0 && (
            <p className="text-sm text-muted-foreground">No faculty users found.</p>
          )}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 font-display text-xl font-semibold">Students</h2>
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <table className="w-full">
            <thead className="border-b border-border bg-muted/40 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="hidden px-6 py-3 sm:table-cell">Email</th>
                <th className="px-6 py-3">Enrolled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {usersQuery.isLoading && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-sm text-muted-foreground">
                    Loading users...
                  </td>
                </tr>
              )}
              {!usersQuery.isLoading && students.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-sm text-muted-foreground">
                    No students found.
                  </td>
                </tr>
              )}
              {students.map((student) => {
                const enrolled = courses.filter((course) => course.studentIds.includes(student.id));
                return (
                  <tr key={student.id} className="transition hover:bg-muted/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-accent to-primary-glow font-semibold text-primary-foreground">
                          {student.name.charAt(0)}
                        </div>
                        <span className="font-medium">{student.name}</span>
                      </div>
                    </td>
                    <td className="hidden px-6 py-4 text-sm text-muted-foreground sm:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {student.email}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {enrolled.slice(0, 3).map((course) => (
                          <span
                            key={course.id}
                            className={`rounded-full bg-gradient-to-r ${course.color} px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white`}
                          >
                            {course.category}
                          </span>
                        ))}
                        {enrolled.length === 0 && (
                          <span className="text-xs text-muted-foreground">None</span>
                        )}
                        {enrolled.length > 3 && (
                          <span className="text-xs text-muted-foreground">
                            +{enrolled.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
