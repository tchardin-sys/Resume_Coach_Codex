import React, { useState } from "react";
import { SavedResume } from "../types";

interface SavedResumesTabProps {
  savedResumes: SavedResume[];
  currentResumeText: string;
  onSaveCurrentResume: (title: string, role?: string, company?: string, score?: number) => void;
  onDeleteResume: (id: string) => void;
  onLoadResume: (resume: SavedResume) => void;
  currentMatchScore?: number;
}

export default function SavedResumesTab({
  savedResumes,
  currentResumeText,
  onSaveCurrentResume,
  onDeleteResume,
  onLoadResume,
  currentMatchScore,
}: SavedResumesTabProps) {
  // Save form states
  const [newTitle, setNewTitle] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Filter/search states
  const [searchQuery, setSearchQuery] = useState("");

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onSaveCurrentResume(
      newTitle.trim(),
      newRole.trim() || undefined,
      newCompany.trim() || undefined,
      currentMatchScore
    );

    // Reset Form & Show confirmation
    setNewTitle("");
    setNewRole("");
    setNewCompany("");
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const filteredResumes = savedResumes.filter((res) => {
    const textMatch = res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (res.lastJobTitle && res.lastJobTitle.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (res.lastCompanyName && res.lastCompanyName.toLowerCase().includes(searchQuery.toLowerCase()));
    return textMatch;
  });

  const getWordCount = (text: string) => {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-bold text-2xl text-slate-800">Saved Resumes Library</h2>
          <p className="text-slate-500 text-sm mt-1">
            Maintain your specialized profile versions and swap between drafts in one click.
          </p>
        </div>
        <div className="text-xs bg-slate-200/50 text-slate-600 font-semibold px-3 py-1.5 rounded-full select-none flex items-center gap-1">
          <span className="material-symbols-outlined text-[16px] text-teal-600">cloud_done</span>
          <span>Stored in Local Sync</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Save Current Resume Form Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm tracking-wider text-slate-700 uppercase flex items-center gap-2">
                <span className="material-symbols-outlined text-teal-600">save_as</span> Save Current Resume
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Save the resume text currently entered in the main workspace as a new version.
              </p>
            </div>

            {currentResumeText.trim().length === 0 ? (
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 text-center">
                <span className="material-symbols-outlined text-slate-400 text-3xl mb-1">hourglass_empty</span>
                <p className="text-xs text-slate-600 font-medium">No resume text to save yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Paste or drag a resume into the Analyzer first.</p>
              </div>
            ) : (
              <form onSubmit={handleSaveSubmit} className="space-y-3.5">
                <div className="space-y-1 bg-teal-50/20 border border-teal-100/40 p-3 rounded-lg text-xs text-slate-600 leading-normal flex items-start gap-2">
                  <span className="material-symbols-outlined text-teal-600 text-[18px]">verified</span>
                  <div>
                    <span className="font-bold text-slate-800 block">Detecting workspace content</span>
                    <span>{getWordCount(currentResumeText)} words / {currentResumeText.length} characters</span>
                    {currentMatchScore !== undefined && (
                      <span className="block mt-0.5 font-bold text-teal-700">Associated score: {currentMatchScore}%</span>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Resume Title / Draft Name *
                  </label>
                  <input
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-850"
                    placeholder="e.g., Senior Project Lead - V2 Salesforce Tailored"
                    type="text"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Target Job Title / Role
                  </label>
                  <input
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-850"
                    placeholder="e.g., Operations Lead"
                    type="text"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Company Name
                  </label>
                  <input
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all text-slate-850"
                    placeholder="e.g., TechCorp Inc."
                    type="text"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-teal-600 text-white font-bold py-2.5 rounded-lg hover:bg-teal-700 transition-all flex items-center justify-center gap-1 text-xs shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]">save</span>
                  <span>Commit to Library</span>
                </button>

                {saveSuccess && (
                  <p className="text-[11px] font-bold text-green-700 text-center animate-pulse">
                    ✓ Resume version saved successfully! Show draft in library.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        {/* Saved Resumes List/Grid */}
        <div className="lg:col-span-8 flex flex-col space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:max-w-xs">
              <span className="material-symbols-outlined text-slate-400 absolute left-3 top-2 text-[18px]">search</span>
              <input
                type="text"
                placeholder="Search by title, role or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-[16px]"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
            </div>
            <div className="text-xs text-slate-400 font-medium">
              Showing {filteredResumes.length} of {savedResumes.length} total drafts
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredResumes.map((draft) => (
              <div
                key={draft.id}
                className="bg-white rounded-xl border border-slate-200 p-5 hover:border-teal-300 card-shadow hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-3 mb-2.5">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm leading-snug">
                        {draft.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">Saved on {draft.savedAt}</p>
                    </div>

                    {draft.associatedScore !== undefined && (
                      <div className="bg-teal-50 text-teal-700 px-2 py-1 rounded border border-teal-100 flex items-center gap-0.5 text-[10px] font-bold">
                        <span className="material-symbols-outlined text-[12px]">analytics</span>
                        {draft.associatedScore}% Match
                      </div>
                    )}
                  </div>

                  {draft.lastJobTitle && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-655 font-medium mt-1">
                      <span className="material-symbols-outlined text-slate-400 text-[16px]">work</span>
                      <span>{draft.lastJobTitle}</span>
                      {draft.lastCompanyName && (
                        <>
                          <span className="text-slate-300">&#8226;</span>
                          <span className="text-slate-500">{draft.lastCompanyName}</span>
                        </>
                      )}
                    </div>
                  )}

                  <div className="mt-3 bg-slate-50 rounded-lg p-3 border border-slate-100/50">
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 text-ellipsis whitespace-pre-wrap font-normal italic">
                      {draft.resumeText}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-[11px] font-medium text-slate-400">
                    {getWordCount(draft.resumeText)} words
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => onDeleteResume(draft.id)}
                      className="text-slate-400 hover:text-red-500 p-1.5 rounded hover:bg-slate-50 transition-colors"
                      title="Delete profile"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                    <button
                      onClick={() => onLoadResume(draft)}
                      className="bg-slate-100 hover:bg-teal-500 hover:text-white text-teal-700 font-bold px-3 py-1.5 rounded-lg text-xs transition-all flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">call_made</span>
                      <span>Load Draft</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {filteredResumes.length === 0 && (
              <div className="col-span-12 text-center py-12 bg-white rounded-xl border border-slate-200">
                <span className="material-symbols-outlined text-slate-300 text-[48px] mb-2 leading-none">
                  folder_open
                </span>
                <p className="text-slate-400 text-sm font-medium">No matching resume drafts found.</p>
                <p className="text-slate-400 text-xs mt-1">Try resetting the baseline or save your currently loaded layout.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
