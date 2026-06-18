import React, { useState } from "react";
import { JournalEntry } from "../types";

interface JournalTabProps {
  entries: JournalEntry[];
  onAddEntry: (entry: Omit<JournalEntry, "id" | "createdAt">) => void;
  onDeleteEntry: (id: string) => void;
  onGenerateBullets: (entry: JournalEntry) => void;
  generatingBulletId: string | null;
}

export default function JournalTab({
  entries,
  onAddEntry,
  onDeleteEntry,
  onGenerateBullets,
  generatingBulletId,
}: JournalTabProps) {
  const [achievement, setAchievement] = useState("");
  const [measurableResult, setMeasurableResult] = useState("");
  const [toolsUsed, setToolsUsed] = useState("");
  const [skills, setSkills] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!achievement.trim()) return;
    onAddEntry({
      achievement: achievement.trim(),
      measurableResult: measurableResult.trim() || undefined,
      toolsUsed: toolsUsed.trim() || undefined,
      skills: skills.trim() || undefined,
    });
    // Clear form
    setAchievement("");
    setMeasurableResult("");
    setToolsUsed("");
    setSkills("");
  };

  return (
    <section className="bg-slate-50 rounded-2xl p-6 md:p-8 border border-slate-200/50">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="font-bold text-2xl text-slate-800">Accomplishments Journal</h2>
          <p className="text-slate-500 text-sm mt-1">
            Capture your wins as they happen to build a high-impact bullet point library.
          </p>
        </div>
        <div className="text-xs bg-slate-200/50 text-slate-600 font-semibold px-3 py-1.5 rounded-full select-none flex items-center gap-1">
          <span className="material-symbols-outlined text-[16px] text-teal-600">bookmark</span>
          <span>Factual & Verified Only</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Entry Input Form */}
        <div className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <h3 className="font-semibold text-sm tracking-wider text-slate-500 uppercase flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-teal-600">edit_note</span> Add Win Entry
            </h3>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Achievement *
              </label>
              <input
                required
                value={achievement}
                onChange={(e) => setAchievement(e.target.value)}
                className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-800"
                placeholder="e.g., Led Q3 Sales Initiative"
                type="text"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Measurable Result (Numbers/Metrics)
              </label>
              <input
                value={measurableResult}
                onChange={(e) => setMeasurableResult(e.target.value)}
                className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-800"
                placeholder="e.g., Increased revenue by 24% ($200k)"
                type="text"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Tools Used
                </label>
                <input
                  value={toolsUsed}
                  onChange={(e) => setToolsUsed(e.target.value)}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-800"
                  placeholder="Salesforce, Excel"
                  type="text"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Skills Built/Applied
                </label>
                <input
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-800"
                  placeholder="Negotiation, Data Analysis"
                  type="text"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-teal-600 text-white font-bold py-3 rounded-lg hover:bg-teal-700 transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>Add to Journal</span>
            </button>
          </form>
        </div>

        {/* Journal Entries List */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full min-h-[400px]">
            <div className="p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl text-slate-500 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>Recent Achievements</span>
              <span className="bg-slate-200 text-slate-700 font-bold px-2.5 py-0.5 rounded-full text-[10px]">
                Total: {entries.length}
              </span>
            </div>

            <div className="flex-grow p-4 space-y-3 overflow-y-auto max-h-[420px] custom-scrollbar">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-xl border border-slate-100 hover:border-teal-200 hover:bg-slate-50/30 transition-all group relative"
                >
                  <div className="flex justify-between items-start gap-4 mb-1 pr-8">
                    <h4 className="font-bold text-slate-800 text-sm sm:text-base">
                      {entry.achievement}
                    </h4>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap font-medium self-start">
                      {entry.createdAt}
                    </span>
                  </div>

                  {entry.measurableResult && (
                    <p className="text-sm text-slate-600 mb-2 leading-relaxed font-normal">
                      <strong>Result:</strong> {entry.measurableResult}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {entry.toolsUsed &&
                      entry.toolsUsed.split(",").map((t, idx) => (
                        <span key={idx} className="text-[10px] uppercase font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-md">
                          {t.trim()}
                        </span>
                      ))}
                    {entry.skills &&
                      entry.skills.split(",").map((s, idx) => (
                        <span key={idx} className="text-[10px] uppercase font-bold bg-teal-50 text-teal-700 px-2.5 py-0.5 rounded-md">
                          {s.trim()}
                        </span>
                      ))}
                  </div>

                  {/* Operational Controls & AI Tool */}
                  <div className="mt-4 pt-3 border-t border-slate-100/60 flex items-center justify-between gap-2">
                    <button
                      onClick={() => onGenerateBullets(entry)}
                      disabled={generatingBulletId !== null}
                      className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1 transition-all hover:underline disabled:opacity-55 disabled:no-underline"
                    >
                      {generatingBulletId === entry.id ? (
                        <>
                          <svg className="animate-spin h-3 w-3 text-teal-600" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span>Drafting with AI...</span>
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-[16px]">magic_button</span>
                          <span>Generate Resume Bullets</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => onDeleteEntry(entry.id)}
                      className="text-slate-400 hover:text-red-500 flex items-center gap-0.5 text-xs transition-colors p-1"
                      title="Delete Entry"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}

              {entries.length === 0 && (
                <div className="text-center py-12">
                  <span className="material-symbols-outlined text-slate-300 text-[48px] mb-2 leading-none">
                    menu_book
                  </span>
                  <p className="text-slate-400 text-sm font-medium">Your accomplishments journal is empty.</p>
                  <p className="text-slate-400 text-xs mt-1">Start by adding your first project or operational milestone above!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
