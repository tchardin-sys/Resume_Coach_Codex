// Unified interface for auth response
export interface AuthSession {
  token: string;
  user: {
    id: string;
    email: string;
  };
  profile: any;
}

/**
 * Handle user registration against the local Express API.
 */
export async function signUpUser(email: string, password: string, initialData: any): Promise<AuthSession> {
  const normalizedEmail = email.toLowerCase().trim();

  const response = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: normalizedEmail, password, initialData })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Signup request failed.");
  }
  return data;
}

/**
 * Handle user log in against the local Express API.
 */
export async function signInUser(email: string, password: string): Promise<AuthSession> {
  const normalizedEmail = email.toLowerCase().trim();

  const response = await fetch("/api/auth/signin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: normalizedEmail, password })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Sign in failed.");
  }
  return data;
}

/**
 * The server uses stateless JWTs, so logout is handled by clearing local session state.
 */
export async function logOutUser(): Promise<void> {
  return Promise.resolve();
}

/**
 * Save user profile data to the local database.
 */
export async function saveProfileData(
  token: string,
  user: { id: string; email: string },
  profile: any
): Promise<void> {
  void user;
  const response = await fetch("/api/profile/save", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(profile)
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Profile persistence write failed.");
  }
}

/**
 * Fetch profile data for authenticated user.
 */
export async function fetchProfileData(token: string, user: { id: string; email: string }): Promise<any> {
  void user;
  const response = await fetch("/api/profile", {
    headers: {
      "Authorization": `Bearer ${token}`
    }
  });
  if (!response.ok) {
    throw new Error("Unable to fetch local profile contents.");
  }
  return await response.json();
}
