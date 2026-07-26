import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  GraduationCap, Mail, Lock, User, Building2,
  ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, AlertCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in - Lumen LMS" },
      { name: "description", content: "Sign in to your organization's learning platform." },
    ],
  }),
  component: AuthPage,
});

// ── Shared input wrapper ──────────────────────────────────────────────────────
function Field({
  label, icon: Icon, error, children,
}: {
  label: string;
  icon: React.ElementType;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        {children}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs text-destructive">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}
    </div>
  );
}

// ── Login form ────────────────────────────────────────────────────────────────
function LoginForm({ onSwitch }: { onSwitch: () => void }) {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail]       = useState("liam@lms.edu");
  const [password, setPassword] = useState("Password123!");
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login({ email, password });
      await navigate({ to: "/" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="font-display text-3xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Sign in to your organization's workspace.
      </p>

      <form className="mt-8 space-y-4" onSubmit={submit} noValidate>
        <Field label="Email address" icon={Mail}>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@organization.com"
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </Field>

        <Field label="Password" icon={Lock}>
          <input
            type={showPw ? "text" : "password"}
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-10 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="button"
            onClick={() => setShowPw(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </Field>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</>
          ) : (
            <>Sign in <ArrowRight className="h-4 w-4" /></>
          )}
        </button>
      </form>

      {/* Demo credentials */}
      <div className="mt-6 rounded-xl border border-dashed border-border bg-muted/30 p-4">
        <p className="mb-3 text-xs font-semibold text-foreground">Demo accounts (seed first)</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Super Admin", email: "superadmin@lms.edu" },
            { label: "Org Admin",   email: "admin@lms.edu" },
            { label: "Teacher",     email: "elena@lms.edu" },
            { label: "Student",     email: "liam@lms.edu" },
          ].map(d => (
            <button
              key={d.email}
              type="button"
              onClick={() => { setEmail(d.email); setPassword("Password123!"); }}
              className="rounded-lg border border-border bg-card px-3 py-2 text-left transition hover:border-primary"
            >
              <p className="text-xs font-medium">{d.label}</p>
              <p className="text-[11px] text-muted-foreground">{d.email}</p>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Lumen?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="font-medium text-primary hover:underline"
        >
          Request access
        </button>
      </p>
    </div>
  );
}

// ── Register form ─────────────────────────────────────────────────────────────
function RegisterForm({ onSwitch }: { onSwitch: () => void }) {
  const { register } = useAuth();
  const [name, setName]     = useState("");
  const [email, setEmail]   = useState("");
  const [password, setPw]   = useState("");
  const [confirm, setConfirm] = useState("");
  const [orgCode, setOrgCode] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pwMismatch = confirm.length > 0 && password !== confirm;
  const pwWeak = password.length > 0 && password.length < 8;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwMismatch || pwWeak) return;
    setError(null);
    setLoading(true);
    try {
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        organizationCode: orgCode.trim() || undefined,
      });
      setSuccess(result.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
          <CheckCircle2 className="h-8 w-8 text-success" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold">Request submitted!</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {success}
        </p>
        <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">What happens next?</p>
          <ul className="mt-2 space-y-1.5 text-left">
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">1</span>
              Your organization admin reviews your request
            </li>
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">2</span>
              They assign you a role (Teacher or Student)
            </li>
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">3</span>
              You receive access and can sign in
            </li>
          </ul>
        </div>
        <button
          onClick={onSwitch}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground transition hover:opacity-90"
        >
          Back to Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="font-display text-3xl font-bold tracking-tight">Request access</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your account will be reviewed and approved by your organization admin.
      </p>

      {/* Info banner */}
      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-primary">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>You will not be able to log in until an admin approves your account and assigns your role.</span>
      </div>

      <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
        <Field label="Full name" icon={User}>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            required
            placeholder="Jane Smith"
            autoComplete="name"
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </Field>

        <Field label="Work email" icon={Mail}>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            placeholder="jane@university.edu"
            autoComplete="email"
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </Field>

        <Field
          label="Password"
          icon={Lock}
          error={pwWeak ? "Password must be at least 8 characters" : undefined}
        >
          <input
            type={showPw ? "text" : "password"}
            value={password}
            onChange={e => setPw(e.target.value)}
            required
            minLength={8}
            placeholder="Min. 8 characters"
            autoComplete="new-password"
            className={`h-11 w-full rounded-xl border bg-card pl-10 pr-10 text-sm outline-none transition focus:ring-2 focus:ring-primary/20 ${pwWeak ? "border-destructive focus:border-destructive" : "border-border focus:border-primary"}`}
          />
          <button
            type="button"
            onClick={() => setShowPw(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </Field>

        <Field
          label="Confirm password"
          icon={Lock}
          error={pwMismatch ? "Passwords do not match" : undefined}
        >
          <input
            type="password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            required
            placeholder="Re-enter password"
            autoComplete="new-password"
            className={`h-11 w-full rounded-xl border bg-card pl-10 pr-3 text-sm outline-none transition focus:ring-2 focus:ring-primary/20 ${pwMismatch ? "border-destructive focus:border-destructive" : "border-border focus:border-primary"}`}
          />
        </Field>

        <Field label="Organization code (optional)" icon={Building2}>
          <input
            value={orgCode}
            onChange={e => setOrgCode(e.target.value.toUpperCase())}
            placeholder="e.g. LUMEN"
            maxLength={20}
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 font-mono text-sm uppercase tracking-widest outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </Field>
        <p className="!mt-1 text-xs text-muted-foreground">
          Ask your admin for the organization code. Leave blank if unsure.
        </p>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || pwMismatch || pwWeak}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition hover:opacity-90 hover:-translate-y-px active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</>
          ) : (
            <>Submit request <ArrowRight className="h-4 w-4" /></>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have access?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="font-medium text-primary hover:underline"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}

// ── Left panel ────────────────────────────────────────────────────────────────
function LeftPanel() {
  return (
    <div
      className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between p-12"
      style={{ background: "var(--gradient-hero)" }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 text-primary-foreground">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
          <GraduationCap className="h-5 w-5" />
        </div>
        <span className="font-display text-lg font-bold">Lumen LMS</span>
      </div>

      {/* Feature list */}
      <div className="text-primary-foreground">
        <p className="font-display text-4xl font-bold leading-tight">
          Enterprise learning, built for your organization.
        </p>
        <ul className="mt-8 space-y-4">
          {[
            { title: "Role-based access",     desc: "Super Admin, Admin, Teacher, Student — each with the right permissions." },
            { title: "Organization isolation", desc: "Each org's data is completely separate and secure." },
            { title: "Admin-controlled roles", desc: "Admins approve accounts and assign roles — users never self-assign." },
            { title: "JWT + bcrypt security",  desc: "Industry-standard authentication with encrypted passwords." },
          ].map(f => (
            <li key={f.title} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-white/60" />
              <div>
                <p className="text-sm font-semibold">{f.title}</p>
                <p className="text-xs text-white/60">{f.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom quote */}
      <p className="text-xs text-white/40">
        © {new Date().getFullYear()} Lumen LMS — Enterprise Edition
      </p>

      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -top-20 -left-20 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
    </div>
  );
}

// ── Root page ─────────────────────────────────────────────────────────────────
function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("login");

  return (
    // Full-screen layout — NO sidebar or header
    <div className="fixed inset-0 grid bg-background lg:grid-cols-2">
      <LeftPanel />
      <div className="flex items-center justify-center overflow-y-auto px-6 py-12">
        {mode === "login" ? (
          <LoginForm onSwitch={() => setMode("register")} />
        ) : (
          <RegisterForm onSwitch={() => setMode("login")} />
        )}
      </div>
    </div>
  );
}
