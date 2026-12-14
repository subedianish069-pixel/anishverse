"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

const inputClass =
  "w-full border-0 border-b border-rule bg-transparent py-3 text-sm text-ivory outline-none transition-colors duration-200 placeholder:text-tan/60 focus:border-copper";

const labelClass =
  "block font-mono text-[11px] uppercase tracking-label text-tan";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      if (isSignup) {
        const cleanUsername = username.trim().toLowerCase();

        if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
          throw new Error(
            "Username must be 3–20 characters and contain only letters, numbers, and underscores."
          );
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/confirm`,
            data: {
              username: cleanUsername,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setMessage(
            "Account created! Check your email to confirm your account."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.replace("/");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center bg-transparent text-ivory">
      <div className="mx-auto grid w-full max-w-[1100px] items-center gap-12 px-5 py-12 md:grid-cols-2 md:gap-20 md:px-10">
        {/* THE ENTRANCE */}

        <div className="text-center md:text-left">
          <Image
            src="/anishverse-av-monogram.png"
            alt="ANISHVERSE AV Logo"
            width={56}
            height={56}
            className="mx-auto h-14 w-14 object-contain mix-blend-screen md:mx-0"
            priority
          />

          <h1 className="mt-6 font-display text-6xl uppercase leading-none tracking-[0.06em] md:text-7xl">
            Anishverse
          </h1>

          <div className="mx-auto mt-6 h-0.5 w-16 bg-copper md:mx-0" />

          <p className="mt-6 font-mono text-[11px] uppercase tracking-label text-tan">
            Your personal entertainment universe
          </p>

          <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-tan md:mx-0">
            {isSignup
              ? "Create an account to start your own archive of movies, shows, anime and K-Dramas."
              : "Sign in to pick up your tickets and open your archive."}
          </p>
        </div>

        {/* THE FORM */}

        <div className="rounded-sm border border-rule bg-umber p-7 md:p-9">
          <p className="font-mono text-[11px] uppercase tracking-label text-copper">
            {isSignup ? "Join the universe" : "Welcome back"}
          </p>

          <h2 className="mt-3 font-display text-4xl leading-none">
            {isSignup ? "Create account" : "Sign in"}
          </h2>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            {isSignup && (
              <div>
                <label htmlFor="username" className={labelClass}>
                  Username
                </label>

                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9_]+"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose your username"
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-tan">
                  3–20 characters. Letters, numbers and underscores only.
                </p>
              </div>
            )}

            <div>
              <label htmlFor="email" className={labelClass}>
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete={isSignup ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={inputClass}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-sm border border-oxblood bg-oxblood/20 p-3 text-sm text-[#F0A0A8]"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="rounded-sm border border-copper/50 bg-copper/10 p-3 text-sm text-copper"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-sm bg-copper py-4 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <div className="mt-8 border-t border-rule pt-6 text-center">
            <p className="text-sm text-tan">
              {isSignup ? "Already have an account?" : "New to Anishverse?"}
            </p>

            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
                setMessage("");
                setUsername("");
              }}
              className="mt-3 font-mono text-[11px] uppercase tracking-label text-copper transition-colors duration-200 hover:text-copper-hover"
            >
              {isSignup ? "Sign in instead" : "Create an account"}
            </button>
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-6 block w-full text-center font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper"
          >
            ← Back to Discover
          </button>
        </div>
      </div>
    </main>
  );
}