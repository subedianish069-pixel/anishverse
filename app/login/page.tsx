
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#05070d] px-5 py-12 text-white">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/40 via-[#05070d] to-black" />

      <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-[130px]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-10 text-center">
          <div className="mb-4 flex items-center justify-center gap-3">
            <Image
              src="/anishverse-av-monogram.png"
              alt="ANISHVERSE AV Logo"
              width={64}
              height={64}
              className="object-contain"
              priority
            />

            <h1 className="text-3xl font-black tracking-[0.15em] text-white sm:text-4xl">
              ANISHVERSE
            </h1>
          </div>

          <p className="mt-4 text-xs tracking-[0.3em] text-slate-500">
            YOUR PERSONAL ENTERTAINMENT UNIVERSE
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b101c]/90 p-7 shadow-2xl shadow-blue-950/30 backdrop-blur-xl md:p-9">
          <p className="text-xs font-bold tracking-[0.3em] text-blue-400">
            {isSignup ? "JOIN THE UNIVERSE" : "WELCOME BACK"}
          </p>

          <h2 className="mt-4 text-3xl font-black">
            {isSignup ? "Create Account" : "Sign In"}
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {isSignup
              ? "Choose your username and create your ANISHVERSE account."
              : "Sign in to access your personal entertainment universe."}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isSignup && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Username
                </label>

                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9_]+"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose your username"
                  className="w-full rounded-lg border border-white/10 bg-[#050914] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                />

                <p className="mt-2 text-xs text-slate-500">
                  3–20 characters. Letters, numbers and underscores only.
                </p>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Email Address
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-lg border border-white/10 bg-[#050914] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Password
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-white/10 bg-[#050914] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            {message && (
              <p className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-500 py-4 text-sm font-bold tracking-wider text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "PLEASE WAIT..."
                : isSignup
                  ? "CREATE ACCOUNT"
                  : "SIGN IN"}
            </button>
          </form>

          <div className="mt-8 border-t border-white/10 pt-6 text-center">
            <p className="text-sm text-slate-400">
              {isSignup
                ? "Already have an account?"
                : "New to ANISHVERSE?"}
            </p>

            <button
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
                setMessage("");
                setUsername("");
              }}
              className="mt-3 text-sm font-bold text-blue-400 transition hover:text-white"
            >
              {isSignup ? "Sign In Instead" : "Create an Account"}
            </button>
          </div>
        </div>

        <button
          onClick={() => router.push("/")}
          className="mt-8 block w-full text-center text-sm text-slate-500 transition hover:text-blue-400"
        >
          ← Back to ANISHVERSE
        </button>
      </div>
    </main>
  );
}
