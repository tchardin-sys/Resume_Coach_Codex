import React, { useState } from "react";
import { motion } from "motion/react";
import { signUpUser, signInUser } from "../lib/localAuth";

interface AuthPageProps {
  onSuccess: (token: string, user: { id: string; email: string }, profile: any) => void;
}

export default function AuthPage({ onSuccess }: AuthPageProps) {
  const [activeTab, setActiveTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError("Please fill out all required fields.");
      return;
    }
    if (activeTab === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (activeTab === "signup" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      let initialData: any = null;
      if (activeTab === "signup") {
        initialData = {
          jobDescription: localStorage.getItem("rfc_job_desc") || "",
          resume: localStorage.getItem("rfc_resume") || "",
          analysisResult: null,
          journalEntries: [],
          savedResumes: []
        };
        try {
          const rawResult = localStorage.getItem("rfc_analysis_result");
          if (rawResult) initialData.analysisResult = JSON.parse(rawResult);
          
          const rawJournal = localStorage.getItem("rfc_journal_entries");
          if (rawJournal) initialData.journalEntries = JSON.parse(rawJournal);

          const rawSaved = localStorage.getItem("rfc_saved_resumes");
          if (rawSaved) initialData.savedResumes = JSON.parse(rawSaved);
        } catch (err) {
          console.warn("Could not load local session data for initialization", err);
        }
      }

      const session = activeTab === "signup"
        ? await signUpUser(email, password, initialData)
        : await signInUser(email, password);

      // Success callback
      onSuccess(session.token, session.user, session.profile);
    } catch (err: any) {
      console.error("[Authentication Error]", err);
      setError(err?.message || "Authentication failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-page-container" className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div
        id="auth-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden"
      >
        {/* Banner with modern design */}
        <div className="bg-gradient-to-r from-teal-600 to-indigo-700 p-8 text-white text-center">
          <span className="material-symbols-outlined text-5xl select-none mb-3 bg-white/10 p-3 rounded-full">
            assignment_turned_in
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Resume Fit Coach</h1>
          <p className="text-sm text-teal-100 mt-2">
            Sign in to save your resume workspace locally
          </p>
        </div>

        {/* Tab selection */}
        <div className="flex border-b border-slate-100 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab("signin");
              setError(null);
            }}
            className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all ${
              activeTab === "signin"
                ? "bg-white text-teal-600 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("signup");
              setError(null);
            }}
            className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all ${
              activeTab === "signup"
                ? "bg-white text-teal-600 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Auth form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl text-xs leading-relaxed flex items-start gap-3 animate-pulse">
              <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 material-symbols-outlined text-[18px]">
                mail
              </span>
              <input
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 material-symbols-outlined text-[18px]">
                lock
              </span>
              <input
                type="password"
                required
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all text-slate-900"
              />
            </div>
          </div>

          {activeTab === "signup" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 material-symbols-outlined text-[18px]">
                  check_circle
                </span>
                <input
                  type="password"
                  required
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all text-slate-900"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl text-sm hover:bg-teal-700 shadow-md transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? (
              <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
            )}
            <span>{activeTab === "signup" ? "Get Started" : "Sign In To Account"}</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
}
