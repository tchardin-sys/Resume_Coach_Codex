import { JournalEntry, AnalysisResult, SavedResume } from "./types";

export const initialSavedResumes: SavedResume[] = [
  {
    id: "resume-1",
    title: "Operations Lead (Base Blueprint)",
    resumeText: `Operations Lead - Experienced Team Manager

Experience:
- Directed strategic planning and team leadership for full product software lifecycle.
- Successfully aligned product roadmaps with stakeholder management objectives across 4 departments.
- Oversaw budget management of technical projects (values undisclosed) ensuring agile methodology compliance.
- Built internal workflows to maximize team efficiency gains.`,
    lastJobTitle: "Operations Lead",
    lastCompanyName: "TechCorp Inc.",
    savedAt: "June 9, 2026",
    associatedScore: 85
  },
  {
    id: "resume-2",
    title: "Product Manager (Technical Profile)",
    resumeText: `Technical Product Manager

Professional Summary:
- Focused on SaaS product optimization with robust key performance metrics.
- Led squad of 8 engineers and 2 UX designers using Agile Scrum methodology.
- Defined high-level strategic roadmap timelines aligned with enterprise customer cohorts.
- Proficient in JIRA, Confluence, Amplitude, and high-frequency data models.`,
    lastJobTitle: "Technical Product Manager",
    lastCompanyName: "SaaSify Co",
    savedAt: "May 24, 2026",
    associatedScore: 72
  },
  {
    id: "resume-3",
    title: "Software Engineer Specialist",
    resumeText: `Senior Frontend Developer

Technical Expertise:
- React 18, TypeScript, Tailwind CSS, Node.js, NextJS, Vite.
- Engineered 14 client-facing SPA layout flows with high accessibility compliance (WCAG AA).
- Optimized client side performance, reducing bundle resource payload sizes by 32%.`,
    lastJobTitle: "Frontend Developer",
    lastCompanyName: "WebMatrix Systems",
    savedAt: "April 15, 2026",
    associatedScore: 60
  }
];

export const initialJobDescription = `Senior Operations & Product Lead
Requirements:
- 5+ years of experience leading cross-functional teams in agile settings.
- Deep knowledge of Salesforce CRM platforms and KPI optimization.
- Experience managing multi-million dollar ($1M+) budgets and tracking monetary scale.
- Strong communication, strategic planning, product roadmap definition, and stakeholder management skills.
- Proficiency with data-driven decision tools like Tableau.`;

export const initialResume = `Operations Lead - Experienced Team Manager

Experience:
- Directed strategic planning and team leadership for full product software lifecycle.
- Successfully aligned product roadmaps with stakeholder management objectives across 4 departments.
- Oversaw budget management of technical projects (values undisclosed) ensuring agile methodology compliance.
- Built internal workflows to maximize team efficiency gains.`;

export const initialAnalysisResult: AnalysisResult = {
  matchScore: 85,
  matchLevel: "STRONG MATCH",
  strongSkills: ["Strategic Planning", "Team Leadership", "Product Roadmap", "Stakeholder Management", "Agile Methodology"],
  suggestedKeywords: ["KPI Optimization", "Cross-functional synergy", "Market Penetration", "Salesforce CRM", "Tableau"],
  resumeGaps: [
    "Missing specific mention of **Salesforce CRM** proficiency required by the target job description.",
    "Budget management experience is mentioned but lacks **monetary scale** (e.g., '$1M+')."
  ],
  quickAdvice: `Rephrase your "Operations Lead" bullet points to emphasize **efficiency gains** in percentages. The job description prioritizes data-driven decisions. If you have any experience with Tableau, move it to the 'Top Skills' section as it is a highly-weighted requirement for this specific company.`
};

export const initialJournalEntries: JournalEntry[] = [
  {
    id: "journal-1",
    achievement: "Automated client onboarding workflow",
    measurableResult: "Reduced manual data entry by 15 hours/week using custom scripts",
    toolsUsed: "Python, Zapier, Google Sheets",
    skills: "Automation, Process Improvement",
    createdAt: "2 days ago"
  },
  {
    id: "journal-2",
    achievement: "Redesigned digital checkout flows",
    measurableResult: "Improved checkout mobile conversion rate by 12% across channels",
    toolsUsed: "Figma, Hotjar, UX Best Practices",
    skills: "UX Design, A/B Testing",
    createdAt: "1 week ago"
  },
  {
    id: "journal-3",
    achievement: "Drove Q2 strategic partnership expansions",
    measurableResult: "Exceeded initial targets by 15% contributing to expansion sales",
    toolsUsed: "Salesforce CRM, LinkedIn Sales Navigator",
    skills: "Sales Strategy, Partnership Management",
    createdAt: "3 weeks ago"
  }
];
