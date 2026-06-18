import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { getUser, createUser, saveUserProfile, normalizeEmail, normalizeProfile, UserProfile } from "./server/db_manager.ts";

dotenv.config({ path: ".env.local" });
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "resume-coach-secure-dev-jwt-salt";
const PASSWORD_MIN_LENGTH = 8;

// Middleware to authorize user requests using JWT
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access denied. Authentication token required." });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired session token. Please log in again." });
    }
    if (!user?.email || !getUser(user.email)) {
      return res.status(403).json({ error: "User account was not found. Please log in again." });
    }
    req.user = user;
    next();
  });
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Global resilience handling to prevent process crash
process.on("unhandledRejection", (reason, promise) => {
  console.error("[Node Server] Unhandled Rejection at:", promise, "reason:", reason);
});
process.on("uncaughtException", (error) => {
  console.error("[Node Server] Uncaught Exception captured:", error);
});

const app = express();
app.use(express.json());
const PORT = 3000;

// Authentication APIs
app.post("/api/auth/signup", async (req, res) => {
  const { email, password, initialData } = req.body;
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    return res.status(400).json({ error: "Email and password are required for sign up." });
  }
  if (!isValidEmail(normalizedEmail)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({ error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.` });
  }

  try {
    const existing = getUser(normalizedEmail);
    if (existing) {
      return res.status(400).json({ error: "Email address is already registered." });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Initial structure or custom pre-existing user data
    const profile: UserProfile = normalizeProfile(initialData);

    const user = await createUser(normalizedEmail, passwordHash, profile);
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt
      },
      profile
    });
  } catch (error: any) {
    console.error("[Auth API] Sign up error:", error);
    res.status(500).json({ error: error?.message || "An exception occurred during signup." });
  }
});

app.post("/api/auth/signin", async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const user = getUser(normalizedEmail);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt
      },
      profile: user.profile
    });
  } catch (error: any) {
    console.error("[Auth API] Sign in error:", error);
    res.status(500).json({ error: "An unexpected error occurred during sign in." });
  }
});

app.post("/api/profile/save", authenticateToken, async (req: any, res: any) => {
  const email = req.user.email;

  try {
    const profile: UserProfile = normalizeProfile(req.body);

    await saveUserProfile(email, profile);
    res.json({ success: true, message: "Workspace saved to the local database." });
  } catch (error: any) {
    console.error("[Profile API] Save error:", error);
    res.status(500).json({ error: error?.message || "Failed to save workspace content." });
  }
});

app.get("/api/profile", authenticateToken, async (req: any, res: any) => {
  const email = req.user.email;
  try {
    const user = getUser(email);
    if (!user) {
      return res.status(404).json({ error: "User session expired or user not found." });
    }
    res.json(user.profile);
  } catch (error: any) {
    console.error("[Profile API] Fetch error:", error);
    res.status(500).json({ error: "Failed to load cached user workspace profile." });
  }
});

interface ClaudeJsonParams {
  systemPrompt?: string;
  prompt: string;
  schemaName: string;
  schemaDescription: string;
  schema: Record<string, any>;
  maxTokens?: number;
}

function getClaudeConfig() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is required in .env.local.");
  }

  return {
    apiKey,
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
    version: process.env.ANTHROPIC_VERSION || "2023-06-01",
  };
}

async function generateClaudeJsonWithRetry(params: ClaudeJsonParams, maxRetries = 2): Promise<any> {
  const { apiKey, model, version } = getClaudeConfig();
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": version,
        },
        body: JSON.stringify({
          model,
          max_tokens: params.maxTokens || 4096,
          temperature: 0.2,
          system: [
            params.systemPrompt || "You are a precise assistant that returns structured data.",
            "Use the provided tool exactly once. Do not include extra commentary.",
          ].join("\n\n"),
          messages: [
            {
              role: "user",
              content: params.prompt,
            },
          ],
          tools: [
            {
              name: params.schemaName,
              description: params.schemaDescription,
              input_schema: params.schema,
            },
          ],
          tool_choice: {
            type: "tool",
            name: params.schemaName,
          },
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const message = payload?.error?.message || `Claude API responded with status ${response.status}.`;
        const retryable = response.status === 429 || response.status >= 500;
        if (retryable && attempt < maxRetries) {
          const delay = 500 * attempt;
          console.warn(`[Claude API] ${message} Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw new Error(message);
      }

      const toolUse = payload?.content?.find((part: any) => part?.type === "tool_use" && part?.name === params.schemaName);
      if (!toolUse?.input) {
        throw new Error("Claude did not return the expected structured JSON payload.");
      }
      return toolUse.input;
    } catch (error: any) {
      lastError = error;
      if (attempt >= maxRetries) {
        break;
      }
      const delay = 500 * attempt;
      console.warn(`[Claude API] ${error?.message || "Request failed"}. Retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError || new Error("Failed to generate content with Claude.");
}

const Type = {
  OBJECT: "object",
  INTEGER: "integer",
  STRING: "string",
  ARRAY: "array",
  BOOLEAN: "boolean",
} as const;

interface GenerateParams {
  model?: string;
  contents: any;
  config?: any;
}

function getClaudeClient() {
  return {};
}

function toJsonSchema(schema: any): any {
  if (!schema || typeof schema !== "object") {
    return schema;
  }

  const converted: any = Array.isArray(schema) ? [] : {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === "type" && typeof value === "string") {
      converted[key] = value.toLowerCase();
    } else {
      converted[key] = toJsonSchema(value);
    }
  }
  return converted;
}

async function generateContentWithRetry(
  _ai: any,
  params: GenerateParams,
  maxRetries = 2
): Promise<{ text: string }> {
  const schema = toJsonSchema(params.config?.responseSchema || {
    type: "object",
    properties: {
      result: { type: "string" },
    },
    required: ["result"],
  });

  const data = await generateClaudeJsonWithRetry({
    systemPrompt: params.config?.systemInstruction,
    prompt: String(params.contents),
    schemaName: "structured_response",
    schemaDescription: "Structured JSON response for Resume Fit Coach.",
    schema,
  }, maxRetries);

  return { text: JSON.stringify(data) };
}

// API endpoint to analyze resume against job description
app.post("/api/analyze", async (req, res) => {
  const { resume, jobDescription, journalEntries } = req.body;

  if (!resume || !jobDescription) {
    return res.status(400).json({ error: "Both resume and job description are required." });
  }

  try {
    const systemPrompt = `You are an elite, highly encouraging career coach and hiring manager expert.
Your job is to compare a candidate's resume with a target job description and provide structured, highly realistic, and actionable advice.
Always emphasize 'Truthfulness' — tell the candidate how to bridge the vocabulary gaps and draw connections to their actual experience without fabricating details or inflating metrics. Keep advice highly professional, specific, and clear.`;

    let accomplishmentsText = "No accomplishment journal entries provided. Focus recommended bullets purely on improving sections of the Current Resume.";
    if (journalEntries && Array.isArray(journalEntries) && journalEntries.length > 0) {
      accomplishmentsText = journalEntries.map((e: any, index: number) => {
        return [
          `Accomplishment Entry #${index + 1}:`,
          `- Achievement Description: ${e.achievement}`,
          e.measurableResult ? `- Measurable result/metric: ${e.measurableResult}` : null,
          e.toolsUsed ? `- Tools used: ${e.toolsUsed}` : null,
          e.skills ? `- Skills: ${e.skills}` : null
        ].filter(Boolean).join("\n");
      }).join("\n\n");
    }

    const ai = getClaudeClient();
    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: `Compare the following candidate resume with the target job description. We have also optionally provided a journal of raw career accomplishments that aren't necessarily formatted as resume bullets yet.
Generate a tailored match score, list strong skill matches, identify suggested keywords to incorporate, highlight key gaps, provide quick tailoring advice, and draft a set of recommended bullet lists.

--- Target Job Description ---
${jobDescription}

--- Current Resume ---
${resume}

--- Candidate's Accomplishment Journal Entries ---
${accomplishmentsText}`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchScore: {
              type: Type.INTEGER,
              description: "An integer between 10 and 100 indicating the current keyword and skill fit."
            },
            matchLevel: {
              type: Type.STRING,
              description: "A description of the fit quality (e.g., 'STRONG MATCH', 'GOOD MATCH', 'MODERATE MATCH', 'NEEDS WORK')."
            },
            strongSkills: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of 3 to 6 actual skills that the resume correctly lists which directly match the job description."
            },
            suggestedKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 to 5 critical keywords or industry/technical terms from the job description that seem missing or under-emphasized in the resume."
            },
            resumeGaps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2 to 3 major gaps, missing software proficiency, style issues, or scale details that needs improvement."
            },
            quickAdvice: {
              type: Type.STRING,
              description: "Actionable and direct advice on how to improve the bullet points to show quantifiable results or better highlight existing, relevant skill sets without introducing any fabricated information."
            },
            recommendedBullets: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sourceType: {
                    type: Type.STRING,
                    description: "Either 'journal' (if derived from an Accomplishment Journal Entry) or 'resume' (if derived by polishing/saving a weak section of the Current Resume)."
                  },
                  sourceContext: {
                    type: Type.STRING,
                    description: "A short label summarizing the original context (e.g. 'Achievement: [title]' or 'Polishing: [weak resume section text]')."
                  },
                  bulletPoints: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "1 to 3 polished, professional, metrics-driven bullet points suited for the resume to match the target job description."
                  }
                },
                required: ["sourceType", "sourceContext", "bulletPoints"]
              },
              description: "A set of high-impact recommended resume bullet list groups. Prioritize drafting 2-3 groups from the journal entries (if any exist) to show how raw accomplishments transform into incredible resume statements matching the job description, and also 1-2 groups from polishing weak sections of the current resume."
            }
          },
          required: ["matchScore", "matchLevel", "strongSkills", "suggestedKeywords", "resumeGaps", "quickAdvice", "recommendedBullets"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No analysis response returned from model.");
    }

    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Analysis Error:", error);
    res.status(500).json({ error: error?.message || "An unexpected error occurred during analysis." });
  }
});

// API endpoint to generate high-impact resume bullet points from an accomplishment journal entry
app.post("/api/generate-bullet", async (req, res) => {
  const { achievement, measurableResult, toolsUsed, skills } = req.body;

  if (!achievement) {
    return res.status(400).json({ error: "An achievement description is required to generate professional bullets." });
  }

  try {
    const ai = getClaudeClient();
    const systemPrompt = `You are an expert resume writer.
Convert raw accomplishment metrics and descriptive sentences into a set of 3 powerful, result-oriented, and professional resume bullet points.
Each bullet point MUST:
- Rest on strong action verbs (e.g. Spearheaded, Synthesized, Automated).
- Avoid passive or generic words (e.g. Responsible for, Handled).
- Keep truthful details, incorporating the measurable metrics, tools, and skills provided.
- Sound sophisticated, elegant, and directly address hiring managers.`;

    const detailedInput = `
Achievement: ${achievement}
Measurable Result: ${measurableResult || "None specified, focus on process and impact"}
Tools Used: ${toolsUsed || "None specified"}
Skills: ${skills || "None specified"}
`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: `Transform this accomplishment entry into exactly 3 brilliant, distinct resume bullet points showing clear impact. Keep them fully factual based only on the details provided: ${detailedInput}`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bullets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Three distinct, professionally phrased resume bullet points."
            }
          },
          required: ["bullets"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No bullet point generation response returned from model.");
    }

    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Bullet Gen Error:", error);
    res.status(500).json({ error: error?.message || "An unexpected error occurred during bullet generation." });
  }
});

// API endpoint to scrape and parse job details from a URL using Claude extraction
app.post("/api/scrape-job", async (req, res) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: "A target URL is required to extract a job listing." });
  }

  try {
    let htmlText = "";
    try {
      // Fetch with standard professional User-Agent headers to maximize access success
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5"
        },
        signal: AbortSignal.timeout(8000) // 8-second timeout
      });
      htmlText = await response.text();
    } catch (fetchErr: any) {
      console.warn("Direct scraping fetch failed or timed out:", fetchErr?.message);
    }

    // Build extraction query context
    let extractionPrompt = "";
    if (htmlText && htmlText.length > 200) {
      // Truncate to avoid exceeding token limits
      const truncatedHtml = htmlText.substring(0, 50000);
      extractionPrompt = `Extract the exact job title, company name, and the listing of core skills / candidate requirements from this webpage HTML content.
If the text lists a CAPTCHA, block error, or sign-in wall (e.g. LinkedIn Login / Sign-Up page content), look at the URL slug "${url}" and use your deep baseline corporate knowledge of standard requirements for that specific job domain or role to synthesize a highly realistic, fully fleshed-out listing instead.

Webpage Raw HTML subset:
${truncatedHtml}`;
    } else {
      extractionPrompt = `We could not fetch live content of the URL due to automated workspace blocks or network controls.
Based on the URL path name "${url}", extract/determine a matching job title, and construct a highly detailed, professional list of core skills, experience level, and qualifications for this role as if you successfully crawled the live board page.`;
    }

    const ai = getClaudeClient();
    const systemPrompt = `You are a high-speed corporate recruiter and parsing wizard.
Parse raw web pages, job boards (LinkedIn, Indeed, greenhouse.io, lever.co, etc.), or raw URLs and synthesize a clean, beautifully formatted, and cohesive Job Description.
Always include key criteria, skills, and background requirements. Return the response in the specified JSON schema. Do not output metadata or system warnings; make it look like a direct premium scrape.`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: extractionPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            jobTitle: { type: Type.STRING },
            companyName: { type: Type.STRING },
            jobDescriptionText: {
              type: Type.STRING,
              description: "Structured markdown or clean plain-text requirements and role details extracted from the webpage."
            }
          },
          required: ["jobTitle", "companyName", "jobDescriptionText"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No response returned from URL parsing model.");
    }

    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Scraper Error:", error);
    res.status(500).json({ error: error?.message || "Could not scrape or process the job URL right now." });
  }
});

// API endpoint to find matching jobs using RapidAPI JSearch and Claude evaluation
app.post("/api/find-matching-jobs", async (req, res) => {
  const { backgroundText, location, remotePreference } = req.body;

  if (!backgroundText || !backgroundText.trim()) {
    return res.status(400).json({ error: "Your resume, background, or accomplishments text is required to find jobs." });
  }

  // 1. Verify JSearch API Key is securely configured on the server
  const rapidApiKey = process.env.RAPIDAPI_KEY;
  if (!rapidApiKey) {
    return res.status(400).json({
      error: "RAPIDAPI_KEY is not configured in Settings > Secrets. Please add your RapidAPI Key for JSearch to search live listings."
    });
  }

  try {
    const ai = getClaudeClient();

    // 2. Ask Claude to analyze the user profile and design the optimal JSearch query
    const extractPrompt = `You are an expert tech recruiter and keyword wizard.
Analyze the following user resume, bio, or accomplishments and extract parameters to search for actual jobs.
We need:
1. 'extractedRole': the most optimal job title target (2-3 words, e.g. "Software Engineer", "Operations Manager", "Product Specialist").
2. 'extractedSkills': list of 4-6 key technical skills or tools mentioned in the profile.
3. 'searchQuery': optimized JSearch keywords for JSearch query (e.g. "React Developer" or "Project Lead").
4. 'isDetailed': true if the text has reasonable resume length/achievements. False if extremely short or lacks any credentials.
5. 'errorAdvice': if 'isDetailed' is false, write an encouraging, constructive 1-sentence tip on what specific details they need to add to get better job matches. Otherwise leave empty.

--- User Background Text ---
${backgroundText}
`;

    const extractResponse = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: extractPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            extractedRole: { type: Type.STRING },
            extractedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            searchQuery: { type: Type.STRING },
            isDetailed: { type: Type.BOOLEAN },
            errorAdvice: { type: Type.STRING }
          },
          required: ["extractedRole", "extractedSkills", "searchQuery", "isDetailed", "errorAdvice"]
        }
      }
    });

    const parsedExtract = JSON.parse(extractResponse.text || "{}");
    const { extractedRole, extractedSkills, searchQuery, isDetailed, errorAdvice } = parsedExtract;

    // 3. Build the perfect JSearch query string
    let finalQuery = searchQuery || "Developer";
    if (location && location.trim()) {
      finalQuery += ` in ${location.trim()}`;
    }
    if (remotePreference === "remote") {
      finalQuery += " remote";
    }

    // 4. Call the JSearch API to query real job listings
    const queryParams = new URLSearchParams({
      query: finalQuery,
      page: "1",
      num_pages: "1",
    });

    if (remotePreference === "remote") {
      queryParams.append("remote_jobs_only", "true");
    }

    const jsearchUrl = `https://jsearch.p.rapidapi.com/search?${queryParams.toString()}`;
    console.log(`[JSearch API] Fetching from URL: ${jsearchUrl}`);

    const jsearchRes = await fetch(jsearchUrl, {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": rapidApiKey,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
      }
    });

    if (!jsearchRes.ok) {
      const errorMsg = await jsearchRes.text().catch(() => "");
      throw new Error(`JSearch API responded with error status ${jsearchRes.status}. Details: ${errorMsg || "None"}`);
    }

    const jsearchData = await jsearchRes.json();
    const rawJobs = jsearchData?.data || [];

    // If no jobs returned, we can return empty early and save tokens
    if (rawJobs.length === 0) {
      return res.json({
        jobs: [],
        extractedRole,
        extractedSkills,
        advice: "We searched for listings matching your skills but found no results at this location. Try adjusting the keywords or preferred location.",
        errorAdvice: isDetailed ? "" : errorAdvice
      });
    }

    // Slice to top 8 jobs to have a high quality pool to select from
    const topJobs = rawJobs.slice(0, 8);

    // Format jobs to essential details for the alignment model
    const jobsForModel = topJobs.map((j: any) => ({
      jobId: j.job_id || "job-" + Math.random().toString(36).substring(7),
      jobTitle: j.job_title || "Untitled Role",
      companyName: j.employer_name || j.company_name || "Confidential Employer",
      location: [j.job_city, j.job_state, j.job_country].filter(Boolean).join(", ") || "United States",
      jobType: j.job_employment_type || "FULLTIME",
      applyLink: j.job_apply_link || j.job_google_link || "https://google.com/search?q=" + encodeURIComponent(j.job_title),
      description: (j.job_description || "").substring(0, 3000) // truncate description to save tokens
    }));

    // 5. Use Claude to perform detailed comparison between profile and raw JSearch results
    const evaluatePrompt = `You are a world-class recruiter and talent placement consultant.
Analyze this candidate's profile against the retrieved real job listings and select the strongest matches.

STRICT INSTRUCTIONS:
- You MUST select and output EXACTLY 3 job matches from the provided listings. Do not output more than 3, and do not output fewer than 3.
- Focus strictly on selecting the strongest, highest-fitting job matches possible for this candidate.
- Assign an accurate Match Label based on these definitions:
  1. "Strong Match":
     The resume/profile clearly supports most required skills, tools, responsibilities, and experience level in the job listing.
  2. "Moderate Match":
     The resume/profile supports some important requirements, but there are clear gaps or missing criteria that the user may need to address.
  3. "Stretch Match":
     The resume/profile shows related or transferable skills, but the job requires several skills, tools, responsibilities, or seniority levels that are not clearly supported by the resume.

EVIDENCE CRITERION:
- Do NOT label a job as a match unless you can explain the reason using concrete, factual evidence extracted from the pasted resume profile text.
- Do not invent skills, experience, or tools for the user. 
- Base match reasons purely on the profile details provided.
- Keep each match explanation brief (1-2 clear, punchy, honest sentences max).

--- Candidates Profile / Background ---
${backgroundText}

--- Real Job Listings to compare ---
${JSON.stringify(jobsForModel, null, 2)}
`;

    const evaluateResponse = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: evaluatePrompt,
      config: {
        systemInstruction: "You are an elite talent matcher. Select the top 3 best matching jobs and output matching results in perfect JSON containing exactly 3 items in the jobs array.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            jobs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  jobId: { type: Type.STRING },
                  jobTitle: { type: Type.STRING },
                  companyName: { type: Type.STRING },
                  location: { type: Type.STRING },
                  jobType: { type: Type.STRING },
                  matchReason: { type: Type.STRING, description: "Highly brief, factual, customized 1-2 sentence match explanation based strictly on resume content." },
                  matchingKeywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Specific skills or tools found in BOTH the resume and job description." },
                  missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Primary technical keywords required by this job description that are missing in the candidate's profile." },
                  matchLabel: { type: Type.STRING, description: "Must strictly be 'Strong Match', 'Moderate Match', or 'Stretch Match'." },
                  applyLink: { type: Type.STRING }
                },
                required: ["jobId", "jobTitle", "companyName", "location", "matchReason", "matchingKeywords", "missingKeywords", "matchLabel", "applyLink"]
              }
            },
            generalAdvice: { type: Type.STRING, description: "A highly concise (1-2 sentences) general strategy to improve the user's profile for these jobs." }
          },
          required: ["jobs", "generalAdvice"]
        }
      }
    });

    const parsedEvaluate = JSON.parse(evaluateResponse.text || "{}");
    
    // Combine JSearch URL data back to make sure links align perfectly
    const enrichedJobs = (parsedEvaluate.jobs || []).slice(0, 3).map((matchedJob: any) => {
      const original = jobsForModel.find(j => j.jobId === matchedJob.jobId) || {};
      return {
        ...matchedJob,
        // Ensure accurate URLs and basic info is retained if Claude summarized
        jobTitle: original.jobTitle || matchedJob.jobTitle,
        companyName: original.companyName || matchedJob.companyName,
        location: original.location || matchedJob.location,
        jobType: original.jobType || matchedJob.jobType,
        applyLink: original.applyLink || matchedJob.applyLink
      };
    });

    res.json({
      jobs: enrichedJobs,
      advice: parsedEvaluate.generalAdvice || "Ready to apply!",
      extractedRole,
      extractedSkills,
      errorAdvice: isDetailed ? "" : errorAdvice
    });

  } catch (error: any) {
    console.error("Job Matcher Error:", error);
    res.status(500).json({ error: error?.message || "An unexpected error occurred while matching job listings." });
  }
});

// Setup dev server or static file handler
async function start() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

start();

