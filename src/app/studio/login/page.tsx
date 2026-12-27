"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export default function StudioLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Sign in failed.");
      } else {
        router.push("/studio");
        router.refresh();
      }
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5F1] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/images/logo.png"
            alt="AV Films"
            className="h-16 w-16 mx-auto rounded-xl bg-white border border-border-warm object-contain shadow-sm"
          />
          <h1 className="font-display text-3xl font-medium text-ink">AV Films Studio</h1>
          <p className="text-xs text-muted">Private workspace for authorized studio owners only.</p>
        </div>

        <form onSubmit={handleSubmit} className="studio-card rounded-xl p-6 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="avfilms.studio84@gmail.com"
              className="w-full rounded-md border border-border-warm bg-[#F7F5F1] px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter studio password"
              className="w-full rounded-md border border-border-warm bg-[#F7F5F1] px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-md bg-danger/10 border border-danger/20 px-3 py-2 text-xs text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:bg-accent disabled:opacity-60 transition-colors"
          >
            <Lock className="h-3.5 w-3.5" />
            {loading ? "Signing in..." : "Sign in to Studio"}
          </button>

          <Link
            href="/studio"
            className="w-full inline-flex items-center justify-center rounded-md border border-border-warm bg-[#F7F5F1] px-4 py-2 text-xs font-medium text-ink hover:border-accent transition-colors"
          >
            Open Studio Directly →
          </Link>

          <p className="text-[11px] text-muted text-center pt-1">
            Public registration is disabled for security.
          </p>
        </form>

        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-graphite hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to AV Films website
          </Link>
        </div>
      </div>
    </div>
  );
}
