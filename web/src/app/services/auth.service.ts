import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { API_BASE_URL } from './api.constants';

interface AuthenticatedUser {
  userId: number;
  userName: string;
  userEmail: string;
  userCreatedAt: string;
}

interface SignInResponse {
  token: string;
  user: AuthenticatedUser;
}

interface PersistedSession {
  token: string;
  user: AuthenticatedUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private static readonly sessionStorageKey = 'beetector.auth.session';
  private accessToken: string | null = null;
  currentUser: AuthenticatedUser | null = null;

  constructor(private readonly http: HttpClient) {
    this.restoreSession();
  }

  login(userEmail: string, userPassword: string): Observable<void> {
    return this.http
      .post<SignInResponse>(`${API_BASE_URL}/auth/sign-in`, { userEmail, userPassword })
      .pipe(
        tap((response) => {
          this.accessToken = response.token;
          this.currentUser = response.user;
          localStorage.setItem(
            AuthService.sessionStorageKey,
            JSON.stringify({ token: response.token, user: response.user })
          );
        }),
        map(() => undefined)
      );
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  logout(): void {
    this.accessToken = null;
    this.currentUser = null;
    localStorage.removeItem(AuthService.sessionStorageKey);
  }

  private restoreSession(): void {
    const storedSession = localStorage.getItem(AuthService.sessionStorageKey);
    if (!storedSession) {
      return;
    }

    try {
      const session: unknown = JSON.parse(storedSession);
      if (this.isPersistedSession(session)) {
        this.accessToken = session.token;
        this.currentUser = session.user;
        return;
      }
    } catch {
    }

    localStorage.removeItem(AuthService.sessionStorageKey);
  }

  private isPersistedSession(value: unknown): value is PersistedSession {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const session = value as Partial<PersistedSession>;
    const user = session.user;
    return typeof session.token === 'string'
      && typeof user === 'object'
      && user !== null
      && typeof user.userId === 'number'
      && typeof user.userName === 'string'
      && typeof user.userEmail === 'string'
      && typeof user.userCreatedAt === 'string';
  }
}