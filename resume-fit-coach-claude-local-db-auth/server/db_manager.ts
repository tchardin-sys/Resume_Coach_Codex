import fs from "fs";
import path from "path";
import crypto from "crypto";

export interface UserProfile {
  jobDescription: string;
  resume: string;
  analysisResult: any | null;
  journalEntries: any[];
  savedResumes: any[];
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  profile: UserProfile;
}

export interface DatabaseSchema {
  users: { [email: string]: User };
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Queue task execution to prevent simultaneous file write contentions
let fileWritePromise: Promise<void> = Promise.resolve();

function initDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const defaultData: DatabaseSchema = { users: {} };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
  }
}

export function normalizeEmail(email: string): string {
  return String(email || "").toLowerCase().trim();
}

export function normalizeProfile(profile: Partial<UserProfile> | undefined | null): UserProfile {
  return {
    jobDescription: typeof profile?.jobDescription === "string" ? profile.jobDescription : "",
    resume: typeof profile?.resume === "string" ? profile.resume : "",
    analysisResult: profile?.analysisResult ?? null,
    journalEntries: Array.isArray(profile?.journalEntries) ? profile.journalEntries : [],
    savedResumes: Array.isArray(profile?.savedResumes) ? profile.savedResumes : [],
  };
}

// Read database from file system
export function readDb(): DatabaseSchema {
  try {
    initDb();
    const content = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(content) as DatabaseSchema;
  } catch (error) {
    console.error("[Database Manager] Error reading file, resetting database:", error);
    return { users: {} };
  }
}

// Write database atomically
export async function writeDb(db: DatabaseSchema): Promise<void> {
  fileWritePromise = fileWritePromise.then(() => {
    return new Promise((resolve, reject) => {
      try {
        initDb();
        const tempPath = `${DB_FILE}.tmp`;
        fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), "utf-8");
        fs.renameSync(tempPath, DB_FILE);
        resolve();
      } catch (error) {
        console.error("[Database Manager] Atomic file write failed:", error);
        reject(error);
      }
    });
  });
  return fileWritePromise;
}

// Helper core db requests
export function getUser(email: string): User | undefined {
  const db = readDb();
  const normalized = normalizeEmail(email);
  return db.users[normalized];
}

export async function createUser(
  email: string,
  passwordHash: string,
  initialProfile: UserProfile
): Promise<User> {
  const db = readDb();
  const normalized = normalizeEmail(email);

  const newUser: User = {
    id: crypto.randomUUID(),
    email: normalized,
    passwordHash,
    createdAt: new Date().toISOString(),
    profile: normalizeProfile(initialProfile),
  };

  db.users[normalized] = newUser;
  await writeDb(db);
  return newUser;
}

export async function saveUserProfile(
  email: string,
  profile: UserProfile
): Promise<void> {
  const db = readDb();
  const normalized = normalizeEmail(email);

  if (db.users[normalized]) {
    db.users[normalized].profile = normalizeProfile(profile);
    await writeDb(db);
  } else {
    throw new Error("User does not exist to update profile contents.");
  }
}
