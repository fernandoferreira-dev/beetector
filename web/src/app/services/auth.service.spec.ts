import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api.constants';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

function createToken(expiration: number): string {
  return `header.${btoa(JSON.stringify({ exp: expiration }))}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem('beetector.auth.session');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('beetector.auth.session');
  });

  it('restores the authenticated user and token from local storage', () => {
    const token = createToken(Math.floor(Date.now() / 1000) + 3600);
    service.login('user@example.com', 'password').subscribe();
    const request = httpTestingController.expectOne(`${API_BASE_URL}/auth/sign-in`);
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({
      token,
      user: {
        userId: 7,
        userName: 'Conta autenticada',
        userEmail: 'user@example.com',
        userCreatedAt: '2026-01-01T00:00:00'
      }
    });

    const restoredService = TestBed.runInInjectionContext(() => new AuthService());

    expect(restoredService.getAccessToken()).toBe(token);
    expect(restoredService.currentUser?.userEmail).toBe('user@example.com');
  });

  it('clears an expired persisted session instead of restoring it', () => {
    localStorage.setItem('beetector.auth.session', JSON.stringify({
      token: createToken(Math.floor(Date.now() / 1000) - 1),
      user: {
        userId: 7,
        userName: 'Conta autenticada',
        userEmail: 'user@example.com',
        userCreatedAt: '2026-01-01T00:00:00'
      }
    }));

    const restoredService = TestBed.runInInjectionContext(() => new AuthService());

    expect(restoredService.getAccessToken()).toBeNull();
    expect(restoredService.currentUser).toBeNull();
    expect(localStorage.getItem('beetector.auth.session')).toBeNull();
  });

  it('clears the persisted session on logout', () => {
    service.logout();

    expect(localStorage.getItem('beetector.auth.session')).toBeNull();
    expect(service.getAccessToken()).toBeNull();
    expect(service.currentUser).toBeNull();
  });

  it('updates the authenticated profile using the current token and persists the response', () => {
    service.login('user@example.com', 'password').subscribe();
    httpTestingController.expectOne(`${API_BASE_URL}/auth/sign-in`).flush({
      token: 'access-token',
      user: {
        userId: 7,
        userName: 'Conta autenticada',
        userEmail: 'user@example.com',
        userCreatedAt: '2026-01-01T00:00:00'
      }
    });

    service.updateUserTop({
      userName: 'Novo nome',
      userEmail: 'new@example.com'
    }).subscribe();

    const request = httpTestingController.expectOne(`${API_BASE_URL}/users/7`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    expect(request.request.body).toEqual({
      userName: 'Novo nome',
      userEmail: 'new@example.com'
    });

    request.flush({
      userId: 7,
      userName: 'Novo nome',
      userEmail: 'new@example.com',
      userCreatedAt: '2026-01-01T00:00:00'
    });

    expect(service.currentUser?.userName).toBe('Novo nome');
    expect(service.currentUser?.userEmail).toBe('new@example.com');
    expect(JSON.parse(localStorage.getItem('beetector.auth.session') ?? '{}')).toEqual({
      token: 'access-token',
      user: service.currentUser
    });
  });

  it('changes the authenticated user password using the current token', () => {
    service.login('user@example.com', 'password').subscribe();
    httpTestingController.expectOne(`${API_BASE_URL}/auth/sign-in`).flush({
      token: 'access-token',
      user: {
        userId: 7,
        userName: 'Conta autenticada',
        userEmail: 'user@example.com',
        userCreatedAt: '2026-01-01T00:00:00'
      }
    });

    service.changePassword({
      currentPassword: 'old-password',
      newPassword: 'new-password'
    }).subscribe();

    const request = httpTestingController.expectOne(`${API_BASE_URL}/users/7/password`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access-token');
    expect(request.request.body).toEqual({
      currentPassword: 'old-password',
      newPassword: 'new-password'
    });
    request.flush(null);
  });
});
