import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../services/auth.service';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  const authService = { currentUser: null as { userName: string } | null };

  beforeEach(async () => {
    authService.currentUser = null;
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows a sign-in link when no user is authenticated', () => {
    expect(fixture.nativeElement.querySelector('a[routerLink="/login"]')?.textContent.trim())
      .toBe('Iniciar sessão');
  });

  it('welcomes the authenticated user and links to their menu', () => {
    authService.currentUser = { userName: 'Ana' };
    fixture.detectChanges();

    const userMenuLink = fixture.nativeElement.querySelector(
      'a[routerLink="/user_menu"]'
    ) as HTMLAnchorElement;
    expect(userMenuLink.textContent?.trim()).toBe('Bem-vindo, Ana');
  });
});
