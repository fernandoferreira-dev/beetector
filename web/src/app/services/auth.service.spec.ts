import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem('beetector.auth.session');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(AuthService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('beetector.auth.session');
  });

  it('restores the authenticated user and token from local storage', () => {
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

    const restoredService = new AuthService(TestBed.inject(HttpClient));

    expect(restoredService.getAccessToken()).toBe('access-token');
    expect(restoredService.currentUser?.userEmail).toBe('user@example.com');
  });

  it('clears the persisted session on logout', () => {
    service.logout();

    expect(localStorage.getItem('beetector.auth.session')).toBeNull();
    expect(service.getAccessToken()).toBeNull();
    expect(service.currentUser).toBeNull();
  });
});
