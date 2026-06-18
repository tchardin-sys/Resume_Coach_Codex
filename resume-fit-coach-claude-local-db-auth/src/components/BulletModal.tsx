import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

interface BulletModalProps {
  isOpen: boolean;
  onClose: () => void;
  bullets: string[];
  achievementTitle: string;
}

export default function BulletModal({ isOpen, onClose, bullets, achievementTitle }: BulletModalProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleCopyAll = () => {
    const allText = bullets.join("\n");
    navigator.clipboard.writeText(allText);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white p-6 shadow-2xl border border-slate-100"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 mb-4">
              <div>
                <span className="bg-teal-50 text-teal-700 text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">AI Generated Bullets</span>
                <h3 className="mt-2 text-lg font-bold text-slate-850">
                  {achievementTitle || "Journal Accomplishment"}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all rounded-full p-1.5"
                aria-label="Close modal"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Content List */}
            <div className="space-y-4">
              <p className="text-sm text-slate-500">
                Here are 3 tailored bullet points ready to copy and paste directly into your resume:
              </p>
              
              <div className="space-y-3">
                {bullets.map((bullet, i) => (
                  <div
                    key={i}
                    className="group relative flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-50/50 hover:border-teal-200 transition-all"
                  >
                    <span className="material-symbols-outlined mt-0.5 text-teal-600 text-[18px]">verified</span>
                    <p className="text-sm text-slate-700 pr-10 flex-grow font-normal leading-relaxed">
                      {bullet}
                    </p>
                    <button
                      onClick={() => handleCopy(bullet, i)}
                      className="absolute right-3 top-3.5 opacity-60 hover:opacity-100 p-1 hover:bg-white rounded border border-transparent hover:border-slate-100 shadow-sm transition-all focus:outline-none"
                      title="Copy to Clipboard"
                    >
                      <span className="material-symbols-outlined text-[16px] text-slate-500">
                        {copiedIndex === i ? "check" : "content_copy"}
                      </span>
                    </button>
                    {copiedIndex === i && (
                      <span className="absolute right-12 top-4 text-[10px] font-bold text-emerald-600 animate-fade-in bg-white px-1.5 py-0.5 rounded shadow">
                        Copied!
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
              <button
                onClick={onClose}
                className="px-4 py-2 hover:bg-slate-50 rounded-lg text-sm text-slate-500 font-medium transition-colors"
              >
                Done
              </button>
              <button
                onClick={handleCopyAll}
                className="bg-teal-600 text-white font-bold py-2.5 px-5 rounded-lg text-sm hover:bg-teal-700 transition-all flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">content_copy</span>
                {copiedAll ? "All Copied!" : "Copy All Bullets"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
