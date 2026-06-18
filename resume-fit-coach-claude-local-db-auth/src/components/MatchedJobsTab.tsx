import React, { useState } from "react";
import { JournalEntry, MatchedJob, JobSearchResponse } from "../types";

interface MatchedJobsTabProps {
  currentResumeText: string;
  journalEntries: JournalEntry[];
}

export default function MatchedJobsTab({
  currentResumeText,
  journalEntries,
}: MatchedJobsTabProps) {
  // Input form states
  const [backgroundText, setBackgroundText] = useState(currentResumeText || "");
  const [preferredLocation, setPreferredLocation] = useState("");
  const [remotePreference, setRemotePreference] = useState<"any" | "remote" | "onsite" | "hybrid">("any");

  // Fetching state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<JobSearchResponse | null>(null);

  // Local filter states
  const [filterTitle, setFilterTitle] = useState("");
  const [filterLocation, setFilterLocation] = useState("");
  const [filterFit, setFilterFit] = useState<"all" | "Strong Match" | "Moderate Match" | "Stretch Match">("all");

  // Load from Workspace helper
  const handleLoadResumeWorkspace = () => {
    setBackgroundText(currentResumeText);
  };

  // Compile Journal Entries into a profile text helper
  const handleLoadJournalWorkspace = () => {
    if (journalEntries.length === 0) {
      alert("No journal entries found to load. Please add some accomplishments in the Accomplishments Journal tab first!");
      return;
    }
    const compiled = journalEntries
      .map(
        (e) =>
          `Accomplishment:\n- Achievement: ${e.achievement}\n` +
          (e.measurableResult ? `- Impact: ${e.measurableResult}\n` : "") +
          (e.toolsUsed ? `- Tools: ${e.toolsUsed}\n` : "") +
          (e.skills ? `- Skills: ${e.skills}\n` : "")
      )
      .join("\n");
    setBackgroundText(compiled);
  };

  // Trigger search to backend proxy
  const handleFindJobs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backgroundText.trim()) {
      setError("Please provide your resume, background, or accomplishments first.");
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch("/api/find-matching-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          backgroundText,
          location: preferredLocation.trim(),
          remotePreference,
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

      const data: JobSearchResponse = await response.json();
      setResults(data);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to find matching jobs. Please verify your rapid API credentials or internet connectivity.");
    } finally {
      setLoading(false);
    }
  };

  // Local client-side filtering logic
  const filteredJobs = results?.jobs.filter((job) => {
    if (filterTitle.trim() !== "") {
      const q = filterTitle.toLowerCase();
      const matchTitle = job.jobTitle.toLowerCase().includes(q);
      const matchCompany = job.companyName.toLowerCase().includes(q);
      if (!matchTitle && !matchCompany) return false;
    }
    if (filterLocation.trim() !== "") {
      const q = filterLocation.toLowerCase();
      if (!job.location.toLowerCase().includes(q)) return false;
    }
    if (filterFit !== "all") {
      if (job.matchLabel !== filterFit) return false;
    }
    return true;
  }) || [];

  const handleClearFilters = () => {
    setFilterTitle("");
    setFilterLocation("");
    setFilterFit("all");
  };

  return (
    <section className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-bold text-2xl text-slate-800">Smart Job Matcher</h2>
          <p className="text-slate-500 text-sm mt-1">
            Analyze your profile, extract core target criteria, and search JSearch live listings for matching career opportunities.
          </p>
        </div>
        <div className="text-xs bg-indigo-50 text-indigo-700 font-semibold px-3 py-1.5 rounded-full select-none flex items-center gap-1 border border-indigo-150">
          <span className="material-symbols-outlined text-[16px] text-indigo-600">travel_explore</span>
          <span>Powered by Real-Time JSearch API</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Form Controls */}
        <div className="lg:col-span-4 space-y-5">
          <form onSubmit={handleFindJobs} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-wider text-slate-705 uppercase flex items-center gap-2">
                <span className="material-symbols-outlined text-teal-600">manage_search</span> Job Hunt Parameters
              </h3>
            </div>

            {/* Quick Load Buttons to improve UX */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Fill Workspace
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleLoadResumeWorkspace}
                  className="flex-1 bg-slate-50 border border-slate-200 text-slate-700 hover:border-teal-400 hover:bg-teal-50/20 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">description</span>
                  <span>Use Core Resume</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadJournalWorkspace}
                  className="flex-1 bg-slate-50 border border-slate-200 text-slate-700 hover:border-teal-400 hover:bg-teal-50/20 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">history_edu</span>
                  <span>Use Journal Raw</span>
                </button>
              </div>
            </div>

            {/* Resume or Background Area */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Background Bio / Resume Text *
              </label>
              <textarea
                required
                value={backgroundText}
                onChange={(e) => setBackgroundText(e.target.value)}
                rows={10}
                className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-850 custom-scrollbar font-sans"
                placeholder="Paste your professional background, active resume text, or technical accomplishments here to evaluate match fitness..."
              />
            </div>

            {/* Location Preference */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Preferred Location (Optional)
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-slate-400 absolute left-3 top-2.5 text-[18px]">location_on</span>
                <input
                  type="text"
                  value={preferredLocation}
                  onChange={(e) => setPreferredLocation(e.target.value)}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-850"
                  placeholder="e.g., Seattle, WA or Remote"
                />
              </div>
            </div>

            {/* Remote vs On-site */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Work environment Mode
              </label>
              <select
                value={remotePreference}
                onChange={(e) => setRemotePreference(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white text-slate-655"
              >
                <option value="any">Flexible / Any Environment</option>
                <option value="remote">Entirely Remote Jobs</option>
                <option value="onsite">On-Site / Commute Only</option>
                <option value="hybrid">Hybrid Schedules</option>
              </select>
            </div>

            {/* Search Trigger */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-600 text-white font-bold py-2.5 rounded-lg hover:bg-teal-700 transition-all flex items-center justify-center gap-1.5 text-xs shadow-sm disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">travel_explore</span>
              <span>{loading ? "Matching & Querying..." : "Scan & Find Matching Jobs"}</span>
            </button>
          </form>

          {/* Fit Assessment Reference Guide card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4.5 space-y-3.5 shadow-xs">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <span className="material-symbols-outlined text-teal-600 text-[18px]">verified</span>
              Fit Assessment Criteria
            </h4>

            <div className="space-y-3 text-[11px] text-slate-500 leading-relaxed">
              <div className="space-y-0.5">
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Strong Match
                </span>
                <p className="pl-3">
                  The resume clearly supports most required skills, tools, responsibilities, and experience level in the job listing.
                </p>
              </div>

              <div className="space-y-0.5">
                <span className="font-bold text-amber-700 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  Moderate Match
                </span>
                <p className="pl-3">
                  The resume supports some important requirements, but there are clear gaps or missing criteria you may need to address.
                </p>
              </div>

              <div className="space-y-0.5">
                <span className="font-bold text-indigo-700 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  Stretch Match
                </span>
                <p className="pl-3">
                  The resume shows related or transferable skills, but the job requires several skills, tools, responsibilities, or seniority levels that are not clearly supported by your resume.
                </p>
              </div>
            </div>

            <div className="bg-teal-50/40 border border-teal-150/55 rounded-lg p-3 text-[10px] text-teal-800 leading-normal flex items-start gap-1.5">
              <span className="material-symbols-outlined text-teal-600 text-[14px] shrink-0 mt-0.5">verified_user</span>
              <span>
                <strong>Evidence-Based Verification:</strong> Jobs are only matched if specific keywords and qualifications can be factually validated from your submitted resume text.
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Output Panel */}
        <div className="lg:col-span-8 space-y-4">
          {/* Initial State */}
          {!loading && !error && !results && (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
              <div className="w-16 h-16 rounded-full bg-slate-50 text-slate-350 flex items-center justify-center mx-auto mb-4 border border-slate-100">
                <span className="material-symbols-outlined text-[36px]">travel_explore</span>
              </div>
              <h4 className="font-bold text-slate-700 text-lg">No Search Executed Yet</h4>
              <p className="text-slate-400 text-xs max-w-sm mx-auto mt-2 leading-relaxed">
                Provide your background details, enter optional constraints, and click the search button to pull live opportunities corresponding to your unique credentials.
              </p>
            </div>
          )}

          {/* Loading state with animated custom elements */}
          {loading && (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm flex flex-col items-center justify-center space-y-6">
              <div className="relative flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-100 border-t-teal-600"></div>
                <span className="material-symbols-outlined absolute text-teal-600 text-xl animate-pulse">work</span>
              </div>
              <div className="space-y-2">
                <h4 className="font-bold text-slate-700 text-base">Running Job Matching Protocol</h4>
                <div className="text-xs text-slate-500 max-w-sm leading-relaxed space-y-1">
                  <p className="animate-pulse">1. Extracting core technical disciplines with Gemini...</p>
                  <p className="opacity-75">2. Invoking JSearch real-time boards API...</p>
                  <p className="opacity-50">3. Conducting precision alignment validation...</p>
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="bg-red-50/50 border border-red-200 rounded-xl p-6 flex items-start gap-4 shadow-sm animate-fade-in">
              <div className="w-10 h-10 rounded-full bg-red-100/80 text-red-700 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">warning</span>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-red-800 text-sm">Job Search Error</h4>
                <p className="text-xs text-red-655 leading-relaxed font-normal">{error}</p>
                <div className="pt-2">
                  <p className="text-[11px] text-slate-500 leading-normal">
                    💡 <strong>How to resolve:</strong> Check if your <code>RAPIDAPI_KEY</code> is correctly specified in your <strong>Settings &gt; Secrets</strong> list and that JSearch API access remains valid active.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Successful results list */}
          {!loading && !error && results && (
            <div className="space-y-6 animate-fade-in">
              {/* Insight Summary Banner */}
              <div className="bg-gradient-to-r from-teal-500/5 to-indigo-500/5 border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-teal-700 tracking-wide uppercase block">Extracted Search Profile</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">
                      {results.extractedRole || "Matched Specialist"}
                    </span>
                    {results.extractedSkills && results.extractedSkills.length > 0 && (
                      <span className="text-xs text-slate-400">
                        • Verified {results.extractedSkills.length} skills found in background
                      </span>
                    )}
                  </div>
                </div>
                {results.advice && (
                  <p className="text-xs text-slate-500 leading-relaxed max-w-md bg-white p-2.5 rounded-lg border border-slate-100 italic">
                    {results.advice}
                  </p>
                )}
              </div>

              {/* Low Detail Profile Alert advice from model */}
              {results.errorAdvice && (
                <div className="bg-amber-50/40 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-amber-600 text-[20px] select-none shrink-0 mt-0.5">error_outline</span>
                  <div className="space-y-1">
                    <h5 className="font-bold text-amber-900 text-xs">Profile Tailoring Recommendation</h5>
                    <p className="text-xs text-amber-800 leading-relaxed">{results.errorAdvice}</p>
                  </div>
                </div>
              )}

              {/* Dynamic Filtering Controls Widget */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-2 border-b border-slate-100 gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-teal-600 text-[18px]">filter_alt</span>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-750">Filter Curated Matches</h4>
                  </div>
                  {(filterTitle || filterLocation || filterFit !== "all") && (
                    <button
                      onClick={handleClearFilters}
                      className="text-[11px] text-teal-600 hover:text-teal-700 font-bold flex items-center gap-0.5 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[13px]">close</span>
                      Clear Active Filters
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Title / Company filter */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Search Job or Company
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined text-slate-400 absolute left-2.5 top-2.5 text-[15px]">search</span>
                      <input
                        type="text"
                        value={filterTitle}
                        onChange={(e) => setFilterTitle(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                        placeholder="e.g., Software, Netflix..."
                      />
                    </div>
                  </div>

                  {/* Location Filter */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Search Location
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined text-slate-400 absolute left-2.5 top-2.5 text-[15px]">location_on</span>
                      <input
                        type="text"
                        value={filterLocation}
                        onChange={(e) => setFilterLocation(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                        placeholder="e.g., California, Remote..."
                      />
                    </div>
                  </div>

                  {/* Fit strength filter */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Fit Match Strength
                    </label>
                    <select
                      value={filterFit}
                      onChange={(e) => setFilterFit(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 text-slate-700"
                    >
                      <option value="all">All Match Levels</option>
                      <option value="Strong Match">Strong Match Only</option>
                      <option value="Moderate Match">Moderate Match Only</option>
                      <option value="Stretch Match">Stretch Match Only</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Jobs List Header */}
              <div className="flex justify-between items-center px-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Top Curated Matches ({filteredJobs.length} filtered / {results.jobs.length} total)
                </span>
                <span className="text-xs text-slate-400">Sorted by dynamic Gemini alignment</span>
              </div>

              {/* Render dynamic jobs */}
              {results.jobs.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-sm">
                  <span className="material-symbols-outlined text-[36px] text-slate-300">work_off</span>
                  <h4 className="font-bold text-slate-600 text-sm mt-3">No jobs matched search parameters</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
                    The search returned 0 matches from the boards. Try widening your preferred location constraint or adjusting the bio keywords.
                  </p>
                </div>
              ) : filteredJobs.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-sm">
                  <span className="material-symbols-outlined text-[36px] text-slate-300">info</span>
                  <h4 className="font-bold text-slate-600 text-sm mt-3">No jobs match your active filters</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed mb-4">
                    Adjust or clear your Title, Location, or Fit filters to display the {results.jobs.length} matching jobs returned from live job boards.
                  </p>
                  <button
                    onClick={handleClearFilters}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2 rounded-lg text-xs transition-colors"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredJobs.map((job) => {
                    // Match label colors
                    let matchLabelClass = "";
                    if (job.matchLabel === "Strong Match") {
                      matchLabelClass = "bg-emerald-50 text-emerald-700 border-emerald-100";
                    } else if (job.matchLabel === "Moderate Match") {
                      matchLabelClass = "bg-amber-50 text-amber-700 border-amber-100";
                    } else {
                      matchLabelClass = "bg-indigo-50 text-indigo-700 border-indigo-100";
                    }

                    return (
                      <div
                        key={job.jobId}
                        className="bg-white rounded-xl border border-slate-200 p-5 hover:border-teal-300 card-shadow hover:shadow-md transition-all space-y-4"
                      >
                        {/* Title, Company and Badges Header */}
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                          <div className="space-y-0.5">
                            <h4 className="font-bold text-base leading-snug">
                              <a
                                href={job.applyLink || "#"}
                                target="_blank"
                                referrerPolicy="no-referrer"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1.5"
                              >
                                <span>{job.jobTitle}</span>
                                <span className="material-symbols-outlined text-[15px] select-none text-blue-500">open_in_new</span>
                              </a>
                            </h4>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
                              <span className="font-semibold text-slate-700">{job.companyName}</span>
                              <span className="text-slate-300">&#8226;</span>
                              <span className="flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[14px]">location_on</span>
                                {job.location || "Location undisclosed"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {job.jobType && (
                              <span className="bg-slate-100 text-slate-655 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider select-none">
                                {job.jobType}
                              </span>
                            )}
                            <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold select-none flex items-center gap-1 ${matchLabelClass}`}>
                              <span className="material-symbols-outlined text-[13px]">verified_user</span>
                              {job.matchLabel}
                            </span>
                          </div>
                        </div>

                        {/* Match Reason Section */}
                        <div className="bg-slate-50/50 rounded-lg p-3.5 border border-slate-100 flex gap-2">
                          <span className="material-symbols-outlined text-teal-600 text-[18px] select-none shrink-0 mt-0.5">psychology</span>
                          <div className="space-y-0.5">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Match Evaluation</span>
                            <p className="text-xs text-slate-655 leading-relaxed italic font-normal">
                              "{job.matchReason}"
                            </p>
                          </div>
                        </div>

                        {/* Keyword Alignments: Matching vs Missing */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          {/* Matching Resume Keywords */}
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-bold text-emerald-655 uppercase tracking-wider flex items-center gap-1">
                              <span className="material-symbols-outlined text-emerald-600 text-[14px]">task_alt</span>
                              Matching Keywords ({job.matchingKeywords.length})
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {job.matchingKeywords.length > 0 ? (
                                job.matchingKeywords.map((kw, i) => (
                                  <span
                                    key={i}
                                    className="bg-emerald-50 text-emerald-700 text-[10px] font-medium px-2 py-0.5 rounded border border-emerald-100"
                                  >
                                    {kw}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">No exact matches identified</span>
                              )}
                            </div>
                          </div>

                          {/* Missing / Weak Keywords */}
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                              <span className="material-symbols-outlined text-amber-600 text-[14px]">remove_done</span>
                              Missing / Weak Keywords ({job.missingKeywords.length})
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {job.missingKeywords.length > 0 ? (
                                job.missingKeywords.map((kw, i) => (
                                  <span
                                    key={i}
                                    className="bg-slate-105 text-slate-655 text-[10px] font-medium px-2 py-0.5 rounded border border-slate-200"
                                  >
                                    {kw}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[11px] text-emerald-600 italic">No missing keywords! Perfect profile fit</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Link Footer */}
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                          <a
                            href={job.applyLink || "#"}
                            target="_blank"
                            referrerPolicy="no-referrer"
                            rel="noopener noreferrer"
                            className="bg-slate-900 border border-slate-900 text-white hover:bg-teal-650 hover:border-teal-650 hover:text-white font-bold px-3.5 py-1.5 rounded-lg text-xs transition-all flex items-center gap-1.5"
                          >
                            <span>Apply on Job Board</span>
                            <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
