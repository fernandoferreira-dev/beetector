import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, tap, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';

interface AuthenticatedUser {
  userId: number;
  userName: string;
  userEmail: string;
  userCreatedAt: string;
}

export interface UpdateUserTopPayload {
  userName: string;
  userEmail: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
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
  updateUserTop(payload: UpdateUserTopPayload): Observable<AuthenticatedUser> {
    if (!this.currentUser) {
      return throwError(() => new Error('Nenhum utilizador está atualmente autenticado.'));
    }

    const token = this.accessToken;
    if (!token) {
      return throwError(() => new Error('Nenhum token de acesso está disponível.'));
    }

    return this.http
      .patch<AuthenticatedUser>(`${API_BASE_URL}/users/${this.currentUser.userId}`, payload, {
        headers: new HttpHeaders({ Authorization: `Bearer ${token}` })
      })
      .pipe(
        tap((updatedUser) => {
          this.currentUser = updatedUser;
          localStorage.setItem(
            AuthService.sessionStorageKey,
            JSON.stringify({ token, user: updatedUser })
          );
        })
      );
  }
  changePassword(payload: ChangePasswordPayload): Observable<void> {
    if (!this.currentUser) {
      return throwError(() => new Error('Nenhum utilizador está atualmente autenticado.'));
    }

    const token = this.accessToken;
    if (!token) {
      return throwError(() => new Error('Nenhum token de acesso está disponível.'));
    }

    return this.http
      .patch<void>(`${API_BASE_URL}/users/${this.currentUser.userId}/password`, payload, {
        headers: new HttpHeaders({ Authorization: `Bearer ${token}` })
      });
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
      && this.isTokenValid(session.token)
      && typeof user === 'object'
      && user !== null
      && typeof user.userId === 'number'
      && typeof user.userName === 'string'
      && typeof user.userEmail === 'string'
      && typeof user.userCreatedAt === 'string';
  }

  private isTokenValid(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return false;
      }

      const base64Payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const paddedPayload = base64Payload.padEnd(Math.ceil(base64Payload.length / 4) * 4, '=');
      const payload = JSON.parse(atob(paddedPayload)) as {
        exp?: unknown;
      };
      return typeof payload.exp === 'number'
        && Number.isFinite(payload.exp)
        && Date.now() < payload.exp * 1000;
    } catch {
      return false;
    }
  }
}