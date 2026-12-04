let currentUserId: number | null = null;
let currentAccessToken: string | null = null;

export function setCurrentUserId(userId: number): void {
  currentUserId = userId;
}

export function setCurrentAccessToken(token: string): void {
  currentAccessToken = token;
}

export function getCurrentUserId(): number | null {
  return currentUserId;
}

export function getCurrentAccessToken(): string | null {
  return currentAccessToken;
}
