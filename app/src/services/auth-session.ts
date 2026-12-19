let currentUserId: number | null = null;
let currentAccessToken: string | null = null;
let currentUsername: string | null = null;
let currentEmail: string | null = null;

export function setCurrentUserId(userId: number): void {
  currentUserId = userId;
}

export function setCurrentAccessToken(token: string): void {
  currentAccessToken = token;
}

export function setCurrentProfile(username: string, email: string): void {
  currentUsername = username;
  currentEmail = email;
}

export function getCurrentUserId(): number | null {
  return currentUserId;
}

export function getCurrentAccessToken(): string | null {
  return currentAccessToken;
}

export function getCurrentUsername(): string | null {
  return currentUsername;
}

export function getCurrentEmail(): string | null {
  return currentEmail;
}
