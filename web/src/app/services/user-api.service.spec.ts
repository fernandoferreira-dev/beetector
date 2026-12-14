import { provideHttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { UserApiService } from './user-api.service';

@Injectable()
class TestUserApiService extends UserApiService {
  getUrl(): string | null {
    return this.getUserUrl('records');
  }
}

describe('UserApiService', () => {
  let currentUser: AuthService['currentUser'];
  let accessToken: string | null;

  beforeEach(() => {
    currentUser = {
      userId: 7,
      userName: 'Test user',
      userEmail: 'test@example.com',
      userCreatedAt: '2026-01-01T00:00:00'
    };
    accessToken = 'access-token';

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        TestUserApiService,
        {
          provide: AuthService,
          useValue: {
            get currentUser() {
              return currentUser;
            },
            getAccessToken: () => accessToken
          }
        }
      ]
    });
  });

  it('builds a user endpoint for the authenticated session', () => {
    expect(TestBed.inject(TestUserApiService).getUrl()).toBe('/api/users/7/records');
  });

  it('does not build a user endpoint without an authenticated session', () => {
    accessToken = null;

    expect(TestBed.inject(TestUserApiService).getUrl()).toBeNull();
  });
});
