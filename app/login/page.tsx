"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Mode = "login" | "signup";

// Only allow redirects back to pages on this site.
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isSupabaseConfigured) {
      setError("Supabase isn't set up yet. Add your keys to .env.local and restart the app.");
      return;
    }
    setBusy(true);
    const supabase = createClient();

    const { data, error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }
    if (!data.session) {
      // Happens only if "Confirm email" is still turned on in Supabase.
      setError(
        "Account created, but Supabase is asking for email confirmation. Turn off “Confirm email” in Supabase (Authentication → Sign In / Providers → Email), then log in.",
      );
      return;
    }

    router.replace(nextPath());
    router.refresh();
  };

  return (
    <main>
      <header>
        <div>
          <h1>{mode === "login" ? "Log in" : "Create an account"}</h1>
          <p>
            {mode === "login"
              ? "Log in to save splits and see your history."
              : "Sign up with your email and a password."}
          </p>
        </div>
      </header>

      <form className="card" onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" className="active" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>

        <p className="note">
          {mode === "login" ? "No account yet? " : "Already have an account? "}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
            }}
          >
            {mode === "login" ? "Create one" : "Log in"}
          </button>
        </p>
      </form>
    </main>
  );
}
