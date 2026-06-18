export interface SavedResume {
  id: string;
  title: string;
  resumeText: string;
  lastJobTitle?: string;
  lastCompanyName?: string;
  savedAt: string;
  associatedScore?: number;
}

export interface JournalEntry {
  id: string;
  achievement: string;
  measurableResult?: string;
  toolsUsed?: string;
  skills?: string;
  createdAt: string;
}

export interface AnalysisResult {
  matchScore: number;
  matchLevel: string;
  strongSkills: string[];
  suggestedKeywords: string[];
  resumeGaps: string[];
  quickAdvice: string;
  recommendedBullets?: {
    sourceType: "journal" | "resume";
    sourceContext: string;
    bulletPoints: string[];
  }[];
}

export interface MatchedJob {
  jobId: string;
  jobTitle: string;
  companyName: string;
  location: string;
  jobType?: string;
  matchReason: string;
  matchingKeywords: string[];
  missingKeywords: string[];
  matchLabel: "Strong Match" | "Moderate Match" | "Stretch Match";
  applyLink: string;
}

export interface JobSearchResponse {
  jobs: MatchedJob[];
  advice?: string;
  extractedRole?: string;
  extractedSkills?: string[];
  errorAdvice?: string; // If resume lacks enough detail, guide user what to add
}

