import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { signUpWithEmail, useAuth } from "@ascent/supabase";
import { Button, Input } from "@ascent/ui";
import { AuthShell } from "../components/AuthShell";
import { GoogleButton } from "../components/GoogleButton";
import { Divider, ErrorBanner, Field } from "../components/form";

export function SignUpPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/" replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { data, error } = await signUpWithEmail(email, password, displayName);
    setSubmitting(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) {
      navigate("/", { replace: true });
    } else {
      setNotice("Check your email to confirm your account, then sign in.");
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start building and taking quizzes"
      footer={
        <>
          Already have an account?{" "}
          <Link className="font-medium text-brand-600 dark:text-brand-400" to="/login">
            Sign in
          </Link>
        </>
      }
    >
      {notice ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">{notice}</p>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <ErrorBanner message={error} />}
            <Field label="Name" htmlFor="name">
              <Input
                id="name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </Field>
            <Field label="Email" htmlFor="email">
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="password">
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating account…" : "Create account"}
            </Button>
          </form>
          <Divider />
          <GoogleButton label="Continue with Google" />
        </>
      )}
    </AuthShell>
  );
}
