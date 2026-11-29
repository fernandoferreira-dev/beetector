let currentUserId: number | null = null;

export function setCurrentUserId(userId: number): void {
  currentUserId = userId;
}

export function getCurrentUserId(): number | null {
  return currentUserId;
}
