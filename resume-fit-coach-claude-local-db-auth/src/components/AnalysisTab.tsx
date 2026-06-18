import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AnalysisResult } from "../types";

interface AnalysisTabProps {
  resume: string;
  setResume: (val: string) => void;
  jobDescription: string;
  setJobDescription: (val: string) => void;
  onAnalyze: () => void;
  loading: boolean;
  result: AnalysisResult | null;
  errorMessage: string | null;
}

export default function AnalysisTab({
  resume,
  setResume,
  jobDescription,
  setJobDescription,
  onAnalyze,
  loading,
  result,
  errorMessage,
}: AnalysisTabProps) {
  const [showEthics, setShowEthics] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Scraper states
  const [scrapeUrl, setScrapeUrl] = useState("");
  const [scraping, setScraping] = useState(false);
  const [scrapeError, setScrapeError] = useState<string | null>(null);

  // Drag and drop states
  const [isDraggingJd, setIsDraggingJd] = useState(false);
  const [isDraggingResume, setIsDraggingResume] = useState(false);

  // Hidden file input refs
  const jdFileInputRef = useRef<HTMLInputElement>(null);
  const resumeFileInputRef = useRef<HTMLInputElement>(null);

  // SVG parameters for circular dynamic match score gauge
  const radius = 54;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const score = result ? result.matchScore : 0;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  // Read dragged or uploaded file as plain text
  const readUploadedFile = (file: File, targetSetter: (text: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === "string") {
        targetSetter(text);
      }
    };
    reader.onerror = () => {
      alert("Failed to read the file. Please ensure it is a plain text, markdown, or rich text file.");
    };
    reader.readAsText(file);
  };

  // Drag and drop event handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  // Drag and drop event handlers for Target Job Description
  const handleJdDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingJd(true);
  };

  const handleJdDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingJd(false);
  };

  const handleJdDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingJd(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readUploadedFile(file, setJobDescription);
    }
  };

  // Drag and drop event handlers for Current Resume
  const handleResumeDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingResume(true);
  };

  const handleResumeDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingResume(false);
  };

  const handleResumeDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingResume(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      readUploadedFile(file, setResume);
    }
  };

  // Manual file input change handlers
  const handleJdFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readUploadedFile(file, setJobDescription);
    }
  };

  const handleResumeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readUploadedFile(file, setResume);
    }
  };

  // Scrape Job description from URL
  const handleScrape = async () => {
    if (!scrapeUrl.trim()) return;
    setScraping(true);
    setScrapeError(null);

    try {
      const response = await fetch("/api/scrape-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: scrapeUrl.trim() }),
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
      if (data && data.jobDescriptionText) {
        let extractedMain = data.jobDescriptionText;
        if (data.jobTitle && data.companyName) {
          extractedMain = `### ${data.jobTitle} - ${data.companyName}\n\n${extractedMain}`;
        }
        setJobDescription(extractedMain);
        setScrapeUrl(""); // Reset url on successful import
      } else {
        throw new Error("No readable job text extracted from listing.");
      }
    } catch (err: any) {
      console.error(err);
      setScrapeError(err?.message || "Failed to reach or extract details. We recommend copy pasting instead.");
    } finally {
      setScraping(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Dual Textareas Workspace */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
        {/* Hidden File Inputs */}
        <input
          type="file"
          ref={jdFileInputRef}
          onChange={handleJdFileChange}
          accept=".txt,.md,.rtf,.json,.csv"
          className="hidden"
        />
        <input
          type="file"
          ref={resumeFileInputRef}
          onChange={handleResumeFileChange}
          accept=".txt,.md,.rtf,.json,.csv"
          className="hidden"
        />

        {/* Target Job Description Panel */}
        <div className="space-y-3 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="font-semibold text-xs tracking-wider text-slate-500 uppercase flex items-center gap-1.5 focus-within:text-teal-600 transition-colors">
              <span className="material-symbols-outlined text-[18px]">description</span> Target Job Description
            </label>
            <span className="text-[10px] text-slate-400 font-medium">Accepts dragging .txt/.md files</span>
          </div>

          {/* Scrape URL Tool Bar */}
          <div className="flex flex-col gap-1">
            <div className="flex gap-2 items-center bg-white border border-slate-250 rounded-xl p-1.5 shadow-sm">
              <span className="material-symbols-outlined text-teal-600 text-[18px] ml-1.5 select-none leading-none">link</span>
              <input
                type="url"
                placeholder="Extract JD from URL (LinkedIn, Indeed, greenhouse...)"
                value={scrapeUrl}
                onChange={(e) => setScrapeUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleScrape();
                  }
                }}
                className="bg-transparent text-xs w-full focus:outline-none placeholder-slate-400 font-normal outline-none border-none py-1.5 px-1 text-slate-700"
              />
              <button
                type="button"
                disabled={scraping || !scrapeUrl.trim()}
                onClick={handleScrape}
                className="bg-slate-800 text-white hover:bg-slate-950 disabled:opacity-35 disabled:hover:bg-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 shrink-0"
              >
                {scraping ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Extracting...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[14px]">bolt</span>
                    <span>Scrape JD</span>
                  </>
                )}
              </button>
            </div>
            {scrapeError && (
              <p className="text-[11px] text-red-600 font-medium mt-0.5 ml-1">
                {scrapeError}
              </p>
            )}
          </div>

          {/* Textarea Drop Area */}
          <div
            onDragOver={handleDragOver}
            onDragEnter={handleJdDragEnter}
            onDragLeave={handleJdDragLeave}
            onDrop={handleJdDrop}
            className={`relative flex-grow rounded-xl transition-all ${
              isDraggingJd
                ? "ring-2 ring-dashed ring-teal-500 bg-teal-50/20"
                : "bg-white"
            }`}
          >
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="w-full h-80 bg-transparent border border-slate-200 hover:border-slate-300 rounded-xl p-4 text-sm font-normal text-slate-705 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition-all resize-none custom-scrollbar shadow-sm"
              placeholder="Paste the job listing requirements here, or drag-and-drop a target file onto this workspace..."
            />

            {/* Clear Button */}
            {jobDescription && (
              <button
                onClick={() => setJobDescription("")}
                className="absolute right-3 top-3 bg-white/90 hover:bg-slate-50 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm transition-all text-xs"
                title="Clear contents"
              >
                Clear
              </button>
            )}

            {/* Manual File Selector Trigger */}
            <div className="absolute bottom-3 left-4 flex items-center gap-1 text-[11px] text-slate-400 font-medium select-none bg-white/95 px-2.5 py-1 rounded-md border border-slate-100 shadow-sm">
              <span className="material-symbols-outlined text-[14px]">upload_file</span>
              <span>Drag files here or</span>
              <button
                type="button"
                onClick={() => jdFileInputRef.current?.click()}
                className="text-teal-600 hover:text-teal-700 hover:underline font-bold"
              >
                browse
              </button>
            </div>

            {/* Dragging Overlay Backdrop */}
            <AnimatePresence>
              {isDraggingJd && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-teal-50/90 rounded-xl flex flex-col items-center justify-center pointer-events-none p-4 text-center border-2 border-dashed border-teal-500"
                >
                  <span className="material-symbols-outlined text-teal-600 text-[48px] mb-2 animate-bounce">
                    cloud_upload
                  </span>
                  <p className="font-bold text-sm text-teal-850">Drop Job Description file here</p>
                  <p className="text-xs text-teal-600/70 mt-1">Accepts plain text, markdown, or source sheets</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Current Resume Panel */}
        <div className="space-y-3 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="font-semibold text-xs tracking-wider text-slate-500 uppercase flex items-center gap-1.5 focus-within:text-teal-600 transition-colors">
              <span className="material-symbols-outlined text-[18px]">person</span> Current Resume
            </label>
            <span className="text-[10px] text-slate-400 font-medium">Accepts dragging .txt/.md files</span>
          </div>

          <div className="pt-2 flex flex-col gap-1">
            <div className="text-xs text-slate-500 p-2.5 bg-slate-50 rounded-xl border border-dashed border-slate-200/80 font-normal leading-relaxed flex items-center gap-2">
              <span className="material-symbols-outlined text-teal-600">publish</span>
              <span>Quick Upload: drag any plain text resume here to analyze instantly.</span>
            </div>
          </div>

          {/* Textarea Drop Area */}
          <div
            onDragOver={handleDragOver}
            onDragEnter={handleResumeDragEnter}
            onDragLeave={handleResumeDragLeave}
            onDrop={handleResumeDrop}
            className={`relative flex-grow rounded-xl transition-all ${
              isDraggingResume
                ? "ring-2 ring-dashed ring-teal-500 bg-teal-50/20"
                : "bg-white"
            }`}
          >
            <textarea
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              className="w-full h-80 bg-transparent border border-slate-200 hover:border-slate-300 rounded-xl p-4 text-sm font-normal text-slate-705 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition-all resize-none custom-scrollbar shadow-sm"
              placeholder="Paste your current resume details here, or drag-and-drop a resume file onto this workspace..."
            />

            {/* Clear Button */}
            {resume && (
              <button
                onClick={() => setResume("")}
                className="absolute right-3 top-3 bg-white/90 hover:bg-slate-50 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm transition-all text-xs"
                title="Clear contents"
              >
                Clear
              </button>
            )}

            {/* Manual File Selector Trigger */}
            <div className="absolute bottom-3 left-4 flex items-center gap-1 text-[11px] text-slate-400 font-medium select-none bg-white/95 px-2.5 py-1 rounded-md border border-slate-100 shadow-sm">
              <span className="material-symbols-outlined text-[14px]">upload_file</span>
              <span>Drag files here or</span>
              <button
                type="button"
                onClick={() => resumeFileInputRef.current?.click()}
                className="text-teal-600 hover:text-teal-700 hover:underline font-bold"
              >
                browse
              </button>
            </div>

            {/* Dragging Overlay Backdrop */}
            <AnimatePresence>
              {isDraggingResume && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-teal-50/90 rounded-xl flex flex-col items-center justify-center pointer-events-none p-4 text-center border-2 border-dashed border-teal-500"
                >
                  <span className="material-symbols-outlined text-teal-600 text-[48px] mb-2 animate-bounce">
                    cloud_upload
                  </span>
                  <p className="font-bold text-sm text-teal-850">Drop Resume file here</p>
                  <p className="text-xs text-teal-600/70 mt-1">Accepts plain text, markdown, or generated formats</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Floating Quick Action Overlay Connector */}
        <div className="absolute inset-x-0 inset-y-0 pointer-events-none hidden md:flex items-center justify-center">
          <div className="w-px h-full bg-slate-200/50"></div>
          <button
            onClick={onAnalyze}
            disabled={loading}
            className="pointer-events-auto bg-teal-600 text-white w-12 h-12 rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 disabled:scale-100 disabled:opacity-40 disabled:hover:scale-100 cursor-pointer transition-all group border-4 border-slate-100 relative"
            title="Instant Alignment Sync"
          >
            <span className="material-symbols-outlined text-[20px] group-hover:rotate-12 transition-transform animate-pulse">bolt</span>
          </button>
        </div>
      </section>

      {/* Main Analysis Trigger Callout */}
      <div className="flex flex-col items-center justify-center gap-2 py-4">
        <button
          onClick={onAnalyze}
          disabled={loading}
          className="bg-teal-600 text-white hover:bg-teal-700 px-8 py-3.5 rounded-full font-bold text-base card-shadow hover:scale-[1.02] active:scale-[0.98] disabled:scale-100 disabled:opacity-55 disabled:cursor-not-allowed transition-all flex items-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span>Analyzing Details...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined">analytics</span>
              <span>Analyze Resume Now</span>
            </>
          )}
        </button>

        {errorMessage && (
          <p className="text-red-600 text-sm font-medium mt-2 max-w-md text-center bg-red-50 px-4 py-2 rounded-lg border border-red-100">
            {errorMessage}
          </p>
        )}
      </div>

      {/* Results Dashboard Component (Visible if result exists) */}
      {result && (
        <section className="space-y-6 pt-4 border-t border-slate-100">
          <h2 className="font-bold text-2xl text-slate-800 flex items-center gap-2">
            <span className="material-symbols-outlined text-teal-600">analytics</span>
            Analysis Results
          </h2>

          <div className="grid grid-cols-12 gap-6">
            {/* MATCH SCORE BLOCK */}
            <div className="col-span-12 md:col-span-4 bg-white rounded-2xl p-6 border-l-4 border-teal-600 card-shadow flex flex-col items-center justify-center space-y-3 min-h-64 h-full">
              <p className="font-bold text-xs tracking-wider uppercase text-slate-400">Match Score</p>
              
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  {/* Gauge background trail */}
                  <circle
                    className="text-slate-100"
                    cx="72"
                    cy="72"
                    fill="transparent"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                  />
                  {/* Gauge colored progression */}
                  <circle
                    className="text-teal-600 transition-all duration-1000 ease-out"
                    cx="72"
                    cy="72"
                    fill="transparent"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="font-bold text-4xl text-slate-850 tracking-tight">{result.matchScore}%</span>
                </div>
              </div>
              <span className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase">
                {result.matchLevel}
              </span>
            </div>

            {/* TRUTHFULNESS REMINDER BLOCK */}
            <div className="col-span-12 md:col-span-8 bg-red-50 text-red-955 rounded-2xl p-6 border border-red-100 card-shadow flex flex-col justify-between min-h-64 h-full">
              <div className="flex gap-3">
                <span className="material-symbols-outlined text-[28px] text-red-650 mt-0.5 select-none">warning</span>
                <div>
                  <h3 className="font-bold text-lg text-red-955 mb-2">Truthfulness Reminder</h3>
                  <p className="text-sm font-normal text-red-900 leading-relaxed">
                    AI tailoring can bridge vocabulary gaps, but never fabricate experience. Our analysis suggests sticking to quantifiable results you've actually delivered. Integrity is your strongest professional asset during the background check phase.
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-red-200/50 flex justify-start">
                <button
                  type="button"
                  onClick={() => setShowEthics(!showEthics)}
                  className="text-sm font-bold text-red-700 flex items-center gap-1 hover:underline hover:text-red-850 transition-colors"
                >
                  {showEthics ? "Hide Ethics Policy" : "Read Ethics Policy"}{" "}
                  <span className="material-symbols-outlined text-[16px]">{showEthics ? "expand_less" : "arrow_forward"}</span>
                </button>
              </div>

              {showEthics && (
                <div className="mt-4 bg-white/80 p-4 rounded-xl border border-red-150 text-xs text-slate-700 font-normal leading-relaxed animate-fade-in">
                  <p className="font-semibold text-slate-800 mb-1">Coach Ethics Standard:</p>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li><strong>No Fabrication:</strong> Never insert projects, titles, tools, or dates you did not execute.</li>
                    <li><strong>Strategic Rephrasing:</strong> Frame actual tasks to reflect keywords in the JD (e.g., rephrase 'organized files' to 'structured data storage and file recovery workflows' if accurate).</li>
                    <li><strong>Honest Metrics:</strong> Use approximations only if realistic and you can explain the logic on a phone screen.</li>
                  </ol>
                </div>
              )}
            </div>

            {/* METRICS & KEYWORDS BLOCK */}
            <div className="col-span-12 md:col-span-6 bg-white rounded-2xl p-6 border-l-4 border-teal-600 card-shadow card-shadow-hover flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-teal-600">verified</span> Strong Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.strongSkills.map((skill, index) => (
                    <span
                      key={index}
                      className="bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:border-teal-350 hover:text-teal-705 transition-all cursor-default"
                    >
                      {skill}
                    </span>
                  ))}
                  {result.strongSkills.length === 0 && (
                    <p className="text-sm text-slate-400 italic">No direct strength matches detected yet.</p>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-teal-600">key</span> Suggested Keywords
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.suggestedKeywords.map((keyword, index) => (
                    <span
                      key={index}
                      className="bg-teal-50/50 text-teal-700 border border-teal-100/40 px-3 py-1.5 rounded-lg text-xs font-semibold italic"
                    >
                      "{keyword.replace(/"/g, "")}"
                    </span>
                  ))}
                  {result.suggestedKeywords.length === 0 && (
                    <p className="text-sm text-slate-400 italic">No core tailoring keywords identified.</p>
                  )}
                </div>
              </div>
            </div>

            {/* GAPS & ADVICE BLOCK */}
            <div className="col-span-12 md:col-span-6 bg-white rounded-2xl p-6 border-l-4 border-red-600 card-shadow card-shadow-hover flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-red-600">error</span> Resume Gaps
                </h3>
                <ul className="space-y-3">
                  {result.resumeGaps.map((gap, index) => (
                    <li key={index} className="flex items-start gap-2.5 text-sm font-normal text-slate-600 leading-relaxed">
                      <span className="material-symbols-outlined text-red-500 text-[18px] select-none mt-0.5">close</span>
                      <span>
                        {/* Render simple markdown bold syntax **word** as bold tag */}
                        {gap.split("**").map((text, i) => (i % 2 === 1 ? <strong key={i} className="text-slate-850 font-bold">{text}</strong> : text))}
                      </span>
                    </li>
                  ))}
                  {result.resumeGaps.length === 0 && (
                    <p className="text-sm text-emerald-600 italic flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">check_circle</span> No glaring experience gaps found!
                    </p>
                  )}
                </ul>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <h3 className="font-bold text-lg text-slate-850 flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-teal-600">lightbulb</span> Quick Tailoring Advice
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed font-normal">
                  {result.quickAdvice.split("**").map((text, i) => (i % 2 === 1 ? <strong key={i} className="text-slate-850 font-bold">{text}</strong> : text))}
                </p>
              </div>
            </div>

            {/* RECOMMENDED RESUME BULLET LISTS */}
            {result.recommendedBullets && result.recommendedBullets.length > 0 && (
              <div className="col-span-12 bg-white rounded-2xl p-6 border-l-4 border-indigo-500 card-shadow space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                      <span className="material-symbols-outlined text-indigo-650">reviews</span>
                      Recommended Resume Bullets
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      High-impact resume points custom-crafted from your raw Accomplishments Journal and improved areas of your Current Resume.
                    </p>
                  </div>
                  <div className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center gap-1 shrink-0">
                    <span className="material-symbols-outlined text-[13px] text-indigo-600">auto_awesome</span>
                    <span>Tailored Formulations</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                  {result.recommendedBullets.map((group, index) => {
                    const id = `bullet-group-${index}`;
                    const bulletString = group.bulletPoints.map(bullet => `• ${bullet}`).join("\n");
                    return (
                      <div
                        key={index}
                        className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 flex flex-col justify-between transition-all hover:border-indigo-200 hover:bg-indigo-50/5"
                      >
                        <div>
                          <div className="flex justify-between items-start gap-4 mb-2.5">
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              group.sourceType === "journal"
                                ? "bg-teal-50 text-teal-700 border border-teal-100"
                                : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                            }`}>
                              {group.sourceType === "journal" ? "From Accomplishment Journal" : "Polishing Current Resume"}
                            </span>
                            
                            <button
                              type="button"
                              onClick={() => handleCopyText(bulletString, id)}
                              className="text-xs text-slate-500 hover:text-indigo-600 font-semibold flex items-center gap-1 bg-white hover:bg-slate-100 px-2 py-1 rounded border border-slate-200/80 transition-all shadow-sm"
                              title="Copy all bullets in this group"
                            >
                              <span className="material-symbols-outlined text-[14px]">
                                {copiedId === id ? "check" : "content_copy"}
                              </span>
                              <span>{copiedId === id ? "Copied!" : "Copy"}</span>
                            </button>
                          </div>

                          <h4 className="text-xs font-bold text-slate-800 leading-snug mb-3">
                            {group.sourceContext}
                          </h4>

                          <ul className="space-y-2 mt-2">
                            {group.bulletPoints.map((bullet, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-xs text-slate-650 leading-relaxed font-normal">
                                <span className="text-indigo-500 font-bold mt-0.5 select-none text-sm leading-none">•</span>
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
