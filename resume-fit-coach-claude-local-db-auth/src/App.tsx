import React, { useState, useEffect } from "react";
import { JournalEntry, AnalysisResult, SavedResume } from "./types";
import {
  initialJobDescription,
  initialResume,
  initialAnalysisResult,
  initialJournalEntries,
  initialSavedResumes,
} from "./data";
import AnalysisTab from "./components/AnalysisTab";
import JournalTab from "./components/JournalTab";
import SavedResumesTab from "./components/SavedResumesTab";
import MatchedJobsTab from "./components/MatchedJobsTab";
import BulletModal from "./components/BulletModal";
import AuthPage from "./components/AuthPage";
import { motion, AnimatePresence } from "motion/react";
import { logOutUser, saveProfileData, fetchProfileData } from "./lib/localAuth";

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<"analysis" | "journal" | "saved" | "jobs">("analysis");
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Input states
  const [jobDescription, setJobDescription] = useState(() => {
    const saved = localStorage.getItem("rfc_job_desc");
    return saved !== null ? saved : initialJobDescription;
  });
  const [resume, setResume] = useState(() => {
    const saved = localStorage.getItem("rfc_resume");
    return saved !== null ? saved : initialResume;
  });

  // Analysis result state - preloaded with high fidelity initial output matching the design mockup!
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(() => {
    const saved = localStorage.getItem("rfc_analysis_result");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return initialAnalysisResult;
      }
    }
    return initialAnalysisResult;
  });

  // Journal entries state
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    const saved = localStorage.getItem("rfc_journal_entries");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return initialJournalEntries;
      }
    }
    return initialJournalEntries;
  });

  // Saved resumes state
  const [savedResumes, setSavedResumes] = useState<SavedResume[]>(() => {
    const saved = localStorage.getItem("rfc_saved_resumes");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return initialSavedResumes;
      }
    }
    return initialSavedResumes;
  });

  // Loading, API and modal states
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [generatingBulletId, setGeneratingBulletId] = useState<string | null>(null);
  const [modalBullets, setModalBullets] = useState<string[]>([]);
  const [modalTitle, setModalTitle] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Authentication states
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("rfc_token"));
  const [user, setUser] = useState<{ id: string; email: string } | null>(() => {
    const saved = localStorage.getItem("rfc_user");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "synced" | "error">("idle");
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);

  const handleLogout = async () => {
    try {
      await logOutUser();
    } catch (e) {
      console.warn("Error during logout:", e);
    }
    setToken(null);
    setUser(null);
    localStorage.removeItem("rfc_token");
    localStorage.removeItem("rfc_user");
    handleLoadSamples();
    setSyncStatus("idle");
  };

  // Load profile from server when token is loaded or changed
  useEffect(() => {
    if (!token || !user) return;

    const loadUserProfile = async () => {
      try {
        const profile = await fetchProfileData(token, user);
        if (profile) {
          if (profile.jobDescription !== undefined) setJobDescription(profile.jobDescription);
          if (profile.resume !== undefined) setResume(profile.resume);
          if (profile.analysisResult !== undefined) setAnalysisResult(profile.analysisResult);
          if (profile.journalEntries !== undefined) setJournalEntries(profile.journalEntries);
          if (profile.savedResumes !== undefined) setSavedResumes(profile.savedResumes);
          setSyncStatus("synced");
        }
      } catch (err) {
        console.error("Failed to load user profile:", err);
      }
    };

    loadUserProfile();
  }, [token, user]);

  // Function to save profile explicitly or via autosync
  const handleSyncWorkspace = async () => {
    if (!token || !user) return;
    setSyncStatus("saving");

    try {
      await saveProfileData(token, user, {
        jobDescription,
        resume,
        analysisResult,
        journalEntries,
        savedResumes
      });

      setSyncStatus("synced");
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      console.error("Auto-sync failed:", err);
      setSyncStatus("error");
    }
  };

  // Autosync on modification (debounced 1.5s)
  useEffect(() => {
    if (!token) return;
    setSyncStatus("idle");
    const timer = setTimeout(() => {
      handleSyncWorkspace();
    }, 1500);

    return () => clearTimeout(timer);
  }, [jobDescription, resume, analysisResult, journalEntries, savedResumes, token]);

  const handleAuthSuccess = (newToken: string, newUser: { id: string; email: string }, profile: any) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("rfc_token", newToken);
    localStorage.setItem("rfc_user", JSON.stringify(newUser));

    if (profile) {
      if (profile.jobDescription !== undefined) setJobDescription(profile.jobDescription);
      if (profile.resume !== undefined) setResume(profile.resume);
      if (profile.analysisResult !== undefined) setAnalysisResult(profile.analysisResult);
      if (profile.journalEntries !== undefined) setJournalEntries(profile.journalEntries);
      if (profile.savedResumes !== undefined) setSavedResumes(profile.savedResumes);
    }
    setSyncStatus("synced");
  };

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem("rfc_job_desc", jobDescription);
  }, [jobDescription]);

  useEffect(() => {
    localStorage.setItem("rfc_resume", resume);
  }, [resume]);

  useEffect(() => {
    if (analysisResult) {
      localStorage.setItem("rfc_analysis_result", JSON.stringify(analysisResult));
    } else {
      localStorage.removeItem("rfc_analysis_result");
    }
  }, [analysisResult]);

  useEffect(() => {
    localStorage.setItem("rfc_journal_entries", JSON.stringify(journalEntries));
  }, [journalEntries]);

  useEffect(() => {
    localStorage.setItem("rfc_saved_resumes", JSON.stringify(savedResumes));
  }, [savedResumes]);

  // Handle saving current active resume to Saved Resumes library
  const handleSaveCurrentResume = (
    title: string,
    role?: string,
    company?: string,
    score?: number
  ) => {
    const formattedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const newSaved: SavedResume = {
      id: "resume-" + Date.now(),
      title,
      resumeText: resume,
      lastJobTitle: role,
      lastCompanyName: company,
      savedAt: formattedDate,
      associatedScore: score,
    };
    setSavedResumes([newSaved, ...savedResumes]);
  };

  // Delete resume from library
  const handleDeleteResume = (id: string) => {
    setSavedResumes(savedResumes.filter((item) => item.id !== id));
  };

  // Load resume back into workspace editor and switch active view tab
  const handleLoadResume = (draft: SavedResume) => {
    setResume(draft.resumeText);
    if (draft.associatedScore !== undefined) {
      // Keep alignment context
      setAnalysisResult((prev) =>
        prev ? { ...prev, matchScore: draft.associatedScore! } : null
      );
    }
    setActiveTab("analysis");
  };

  // Handle client-side analysis call (calls our server.ts backend)
  const handleAnalyze = async () => {
    if (!jobDescription.trim() || !resume.trim()) {
      setAnalysisError("Please paste both a Target Job Description and Current Resume text.");
      return;
    }

    setLoadingAnalysis(true);
    setAnalysisError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDescription, journalEntries }),
      });

      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/json")) {
        const text = await response.text().catch(() => "");
        let errorMsg = `Server responded with status ${response.status}`;
        if (text.startsWith("<!doctype") || text.startsWith("<html")) {
          errorMsg = "The server returned an HTML page (likely due to a temporary service reload, rate-limiting or routing issue). Please wait a moment and try again.";
        } else {
          try {
            const parsed = JSON.parse(text);
            errorMsg = parsed.error || errorMsg;
          } catch (e) {}
        }
        throw new Error(errorMsg);
      }

      const data: AnalysisResult = await response.json();
      setAnalysisResult(data);
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err?.message || "Failed to finalize analysis. Setup your GEMINI_API_KEY in active Secrets.");
    } finally {
      setLoadingAnalysis(false);
    }
  };

  // Generate resume bullet points from an accomplishment journal entry
  const handleGenerateBullets = async (entry: JournalEntry) => {
    setGeneratingBulletId(entry.id);
    try {
      const response = await fetch("/api/generate-bullet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          achievement: entry.achievement,
          measurableResult: entry.measurableResult,
          toolsUsed: entry.toolsUsed,
          skills: entry.skills,
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/json")) {
        const text = await response.text().catch(() => "");
        let errorMsg = `Server responded with status ${response.status}`;
        if (text.startsWith("<!doctype") || text.startsWith("<html")) {
          errorMsg = "The server returned an HTML page (likely due to a temporary service reload, rate-limiting or routing issue). Please wait a moment and try again.";
        } else {
          try {
            const parsed = JSON.parse(text);
            errorMsg = parsed.error || errorMsg;
          } catch (e) {}
        }
        throw new Error(errorMsg);
      }

      const data = await response.json();
      if (data && Array.isArray(data.bullets)) {
        setModalBullets(data.bullets);
        setModalTitle(entry.achievement);
        setIsModalOpen(true);
      } else {
        throw new Error("No bullet list returned from model.");
      }
    } catch (err: any) {
      console.error(err);
      alert(err?.message || "Could not generate resume bullet points. Please verify environment.");
    } finally {
      setGeneratingBulletId(null);
    }
  };

  // Add accomplishment win to list
  const handleAddJournalEntry = (newVal: Omit<JournalEntry, "id" | "createdAt">) => {
    const standardDate = new Date();
    // Simple custom time format
    const formatted = "Just now";
    const entry: JournalEntry = {
      id: "journal-" + Date.now(),
      achievement: newVal.achievement,
      measurableResult: newVal.measurableResult,
      toolsUsed: newVal.toolsUsed,
      skills: newVal.skills,
      createdAt: formatted,
    };
    setJournalEntries([entry, ...journalEntries]);
  };

  // Delete journal entry from list
  const handleDeleteJournalEntry = (id: string) => {
    setJournalEntries(journalEntries.filter((item) => item.id !== id));
  };

  // Reset inputs back to beautiful sample data
  const handleLoadSamples = () => {
    setJobDescription(initialJobDescription);
    setResume(initialResume);
    setAnalysisResult(initialAnalysisResult);
    setAnalysisError(null);
  };

  if (!token || !user) {
    return <AuthPage onSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="bg-[#f8fafc] text-slate-900 font-sans min-h-screen flex flex-col justify-between">
      {/* Top Banner & Navigation */}
      <div>
        <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-6 h-16 flex justify-between items-center">
            <div className="flex items-center gap-8">
              <span className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <span className="material-symbols-outlined text-teal-600 text-2xl select-none">assignment_turned_in</span>
                Resume Fit Coach
              </span>
              <div className="hidden md:flex gap-6 items-center">
                <button
                  onClick={() => setActiveTab("analysis")}
                  className={`text-sm font-semibold transition-all px-1 py-1 border-b-2 ${
                    activeTab === "analysis"
                      ? "border-teal-600 text-teal-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setActiveTab("journal")}
                  className={`text-sm font-semibold transition-all px-1 py-1 border-b-2 ${
                    activeTab === "journal"
                      ? "border-teal-600 text-teal-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Accomplishments
                </button>
                <button
                  onClick={() => setActiveTab("saved")}
                  className={`text-sm font-semibold transition-all px-1 py-1 border-b-2 ${
                    activeTab === "saved"
                      ? "border-teal-600 text-teal-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Saved Resumes
                </button>
                <button
                  onClick={() => setActiveTab("jobs")}
                  className={`text-sm font-semibold transition-all px-1 py-1 border-b-2 ${
                    activeTab === "jobs"
                      ? "border-teal-600 text-teal-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Find Jobs
                </button>
                <button
                  onClick={handleLoadSamples}
                  className="text-sm font-semibold text-slate-500 hover:text-slate-850 px-2 py-1 rounded hover:bg-slate-50 transition-colors"
                  title="Reload template data"
                >
                  Reset Template Data
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleLoadSamples}
                className="bg-slate-100 text-slate-700 font-bold px-3 py-2 rounded-lg text-xs hover:bg-slate-200 transition-all flex items-center gap-1 cursor-pointer"
                title="Loads standard mockup inputs"
              >
                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                <span className="hidden sm:inline">Reset Baseline</span>
              </button>
              <button
                onClick={handleAnalyze}
                disabled={loadingAnalysis}
                className="bg-teal-600 text-white font-bold px-4 py-2 rounded-lg text-xs hover:bg-teal-700 transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">analytics</span>
                <span>{loadingAnalysis ? "Analyzing..." : "Analyze Resume"}</span>
              </button>

              {/* Beautiful User Menu Dropdown with Email and Logout */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="bg-teal-50/50 hover:bg-teal-50 border border-teal-100 pl-3 pr-2 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer text-slate-800"
                  title="User profile and local database settings"
                >
                  <span className="truncate max-w-[140px] text-teal-800 font-semibold">{user.email}</span>
                  <div className="w-6 h-6 rounded-lg overflow-hidden border border-teal-200 bg-teal-150 p-0.5 select-none shrink-0 flex items-center justify-center font-mono text-[11px] font-bold text-teal-800">
                    {user.email[0].toUpperCase()}
                  </div>
                  <span className="material-symbols-outlined text-[16px] text-teal-600 transition-transform duration-200" style={{ transform: isUserMenuOpen ? 'rotate(180deg)' : 'none' }}>
                    keyboard_arrow_down
                  </span>
                </button>

                <AnimatePresence>
                  {isUserMenuOpen && (
                    <>
                      {/* Invisible backdrop to dismiss click outside */}
                      <div 
                        className="fixed inset-0 z-40 bg-transparent" 
                        onClick={() => setIsUserMenuOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-64 bg-white border border-slate-100 rounded-xl shadow-lg py-2.5 z-50 overflow-hidden"
                      >
                        <div className="px-4 py-2 border-b border-slate-100">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Account Active</p>
                          <p className="text-xs font-bold text-slate-800 truncate mt-0.5" title={user.email}>{user.email}</p>
                        </div>
                        
                        <div className="px-4 py-2 flex items-center justify-between text-xs text-slate-600">
                          <span>Local Save:</span>
                          <span className="flex items-center gap-1 font-semibold">
                            <span className={`h-2 w-2 rounded-full ${syncStatus === 'saving' ? 'bg-amber-400 animate-pulse' : syncStatus === 'synced' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                            {syncStatus === 'saving' ? 'Saving...' : syncStatus === 'synced' ? 'Saved' : 'Save Error'}
                          </span>
                        </div>

                        {lastSavedTime && (
                          <div className="px-4 pb-2 text-[10px] text-slate-400 flex justify-between">
                            <span>Saved at:</span>
                            <span>{lastSavedTime}</span>
                          </div>
                        )}

                        <div className="border-t border-slate-100 mt-2 pt-1.5 px-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              handleSyncWorkspace();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-lg transition-colors text-left cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px] text-slate-500">save</span>
                            Save Workspace Now
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              handleLogout();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg transition-colors text-left cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px] text-red-500">logout</span>
                            Sign Out / Log Out
                          </button>
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Section Container */}
        <main className="max-w-7xl mx-auto px-6 py-8 md:py-12 space-y-8">
          <header className="max-w-3xl">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-3">
              Compare your resume to a job description
            </h1>
            <p className="text-slate-500 text-base md:text-lg font-normal leading-relaxed">
              Get truthful, AI-powered tailoring advice to bridge the gap between your experience and your target role.
            </p>
          </header>

          {/* Navigation Tab Heads */}
          <div className="border-b border-slate-200 flex gap-6">
            <button
              onClick={() => setActiveTab("analysis")}
              className={`pb-3 px-2 font-bold text-sm sm:text-base transition-all flex items-center gap-2 border-b-2 -mb-px ${
                activeTab === "analysis"
                  ? "border-teal-600 text-teal-600"
                  : "border-transparent text-slate-500 hover:text-teal-600"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">analytics</span>
              Resume Analysis
            </button>
            <button
              onClick={() => setActiveTab("journal")}
              className={`pb-3 px-2 font-bold text-sm sm:text-base transition-all flex items-center gap-2 border-b-2 -mb-px ${
                activeTab === "journal"
                  ? "border-teal-600 text-teal-600"
                  : "border-transparent text-slate-500 hover:text-teal-600"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">history_edu</span>
              Accomplishments Journal
            </button>
            <button
              onClick={() => setActiveTab("saved")}
              className={`pb-3 px-2 font-bold text-sm sm:text-base transition-all flex items-center gap-2 border-b-2 -mb-px ${
                activeTab === "saved"
                  ? "border-teal-600 text-teal-600"
                  : "border-transparent text-slate-500 hover:text-teal-600"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">folder_copy</span>
              Saved Resumes
            </button>
            <button
              onClick={() => setActiveTab("jobs")}
              className={`pb-3 px-2 font-bold text-sm sm:text-base transition-all flex items-center gap-2 border-b-2 -mb-px ${
                activeTab === "jobs"
                  ? "border-teal-600 text-teal-600"
                  : "border-transparent text-slate-500 hover:text-teal-600"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">travel_explore</span>
              Find Matching Jobs
            </button>
          </div>

          {/* Switch Tab Content views dynamically */}
          <div>
            {activeTab === "analysis" && (
              <AnalysisTab
                resume={resume}
                setResume={setResume}
                jobDescription={jobDescription}
                setJobDescription={setJobDescription}
                onAnalyze={handleAnalyze}
                loading={loadingAnalysis}
                result={analysisResult}
                errorMessage={analysisError}
              />
            )}
            {activeTab === "journal" && (
              <JournalTab
                entries={journalEntries}
                onAddEntry={handleAddJournalEntry}
                onDeleteEntry={handleDeleteJournalEntry}
                onGenerateBullets={handleGenerateBullets}
                generatingBulletId={generatingBulletId}
              />
            )}
            {activeTab === "saved" && (
              <SavedResumesTab
                savedResumes={savedResumes}
                currentResumeText={resume}
                onSaveCurrentResume={handleSaveCurrentResume}
                onDeleteResume={handleDeleteResume}
                onLoadResume={handleLoadResume}
                currentMatchScore={analysisResult?.matchScore}
              />
            )}
            {activeTab === "jobs" && (
              <MatchedJobsTab
                currentResumeText={resume}
                journalEntries={journalEntries}
              />
            )}
          </div>
        </main>
      </div>

      {/* Styled Footer */}
      <footer className="w-full py-8 border-t border-slate-200 px-6 bg-white mt-16 text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-slate-700">Resume Fit Coach AI Studio</span>
            <span className="text-slate-300">|</span>
            <span>&copy; 2026</span>
          </div>
          <div className="flex gap-6">
            <span className="hover:text-teal-600 cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-teal-600 cursor-pointer transition-colors">Terms of Service</span>
            <span className="hover:text-teal-600 cursor-pointer transition-colors">Contact Support</span>
          </div>
        </div>
      </footer>

      {/* Modern AI Bullet point showcase modal overlay */}
      <BulletModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        bullets={modalBullets}
        achievementTitle={modalTitle}
      />
    </div>
  );
}
