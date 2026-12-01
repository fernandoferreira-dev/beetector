import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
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
    },
    updateUser: jasmine.createSpy('updateUser')
  };

  beforeEach(async () => {
    authService.currentUser = {
      userId: 7,
      userName: 'Conta autenticada',
      userEmail: 'user@example.com',
      userCreatedAt: '2026-01-01T00:00:00'
    };
    authService.updateUser.calls.reset();

    await TestBed.configureTestingModule({
      imports: [AccountComponent],
      providers: [{ provide: AuthService, useValue: authService }]
    }).compileComponents();

    fixture = TestBed.createComponent(AccountComponent);
    fixture.detectChanges();
  });

  it('envia os campos e mostra sucesso apenas após a API responder', () => {
    const updatedUser = {
      ...authService.currentUser,
      userEmail: 'new@example.com',
      userName: 'Novo nome'
    };
    authService.updateUser.and.returnValue(of(updatedUser));

    fixture.componentInstance.userEmail = ' new@example.com ';
    fixture.componentInstance.userName = ' Novo nome ';
    fixture.componentInstance.saveChanges();
    fixture.detectChanges();

    expect(authService.updateUser).toHaveBeenCalledWith({
      userEmail: 'new@example.com',
      userName: 'Novo nome'
    });
    expect(fixture.componentInstance.saveMessage).toBe('Dados atualizados com sucesso');
    expect(fixture.componentInstance.errorMessage).toBe('');
  });

  it('mostra erro e não indica sucesso se o email já estiver ocupado', () => {
    authService.updateUser.and.returnValue(throwError(() => ({ status: 409 })));

    fixture.componentInstance.userEmail = 'taken@example.com';
    fixture.componentInstance.userName = 'Novo nome';
    fixture.componentInstance.saveChanges();
    fixture.detectChanges();

    expect(fixture.componentInstance.saveMessage).toBe('');
    expect(fixture.componentInstance.errorMessage)
      .toBe('Este email já está associado a outra conta.');
  });
});
