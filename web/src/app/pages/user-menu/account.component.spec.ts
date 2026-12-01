import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '../../services/auth.service';
import { AccountComponent } from './account.component';

describe('AccountComponent', () => {
  let fixture: ComponentFixture<AccountComponent>;
  const authService = {
    currentUser: {
      userId: 7,
      userName: 'Conta autenticada',
      userEmail: 'user@example.com',
      userCreatedAt: '2026-01-01T00:00:00'
    }
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccountComponent],
      providers: [{ provide: AuthService, useValue: authService }]
    }).compileComponents();

    fixture = TestBed.createComponent(AccountComponent);
    fixture.detectChanges();
  });

  it('Atualiza os dados do utilizador quando o formulário da conta é submetido', async () => {
    const emailInput = fixture.nativeElement.querySelector('#userEmail') as HTMLInputElement;
    const nameInput = fixture.nativeElement.querySelector('#userName') as HTMLInputElement;

    emailInput.value = 'new@example.com';
    emailInput.dispatchEvent(new Event('input'));
    nameInput.value = 'Novo nome';
    nameInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authService.currentUser.userEmail).toBe('new@example.com');
    expect(authService.currentUser.userName).toBe('Novo nome');
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent)
      .toContain('A API ainda não permite guardar as alterações no servidor.');
  });
});
