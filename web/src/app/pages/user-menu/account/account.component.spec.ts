import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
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
    updateUserTop: jasmine.createSpy('updateUserTop'),
    changePassword: jasmine.createSpy('changePassword')
  };

  beforeEach(async () => {
    authService.currentUser = {
      userId: 7,
      userName: 'Conta autenticada',
      userEmail: 'user@example.com',
      userCreatedAt: '2026-01-01T00:00:00'
    };
    authService.updateUserTop.calls.reset();
    authService.changePassword.calls.reset();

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
    authService.updateUserTop.and.returnValue(of(updatedUser));

    fixture.componentInstance.userEmail = ' new@example.com ';
    fixture.componentInstance.userName = ' Novo nome ';
    fixture.componentInstance.saveChanges();
    fixture.detectChanges();

    expect(authService.updateUserTop).toHaveBeenCalledWith({
      userEmail: 'new@example.com',
      userName: 'Novo nome'
    });
    expect(fixture.componentInstance.saveMessagetop).toBe('Dados atualizados com sucesso');
    expect(fixture.componentInstance.errorMessage).toBe('');
  });

  it('mostra erro e não indica sucesso se o email já estiver ocupado', () => {
    authService.updateUserTop.and.returnValue(throwError(() => ({ status: 409 })));

    fixture.componentInstance.userEmail = 'taken@example.com';
    fixture.componentInstance.userName = 'Novo nome';
    fixture.componentInstance.saveChanges();
    fixture.detectChanges();

    expect(fixture.componentInstance.saveMessagetop).toBe('');
    expect(fixture.componentInstance.errorMessage)
      .toBe('Este email já está associado a outra conta.');
  });

  it('envia a palavra-passe atual e a nova, e limpa os campos após sucesso', () => {
    authService.changePassword.and.returnValue(of(undefined));
    fixture.componentInstance.currentPassword = 'old-password';
    fixture.componentInstance.newPassword = 'new-password';
    fixture.componentInstance.confirmNewPassword = 'new-password';

    fixture.componentInstance.changePassword();

    expect(authService.changePassword).toHaveBeenCalledWith({
      currentPassword: 'old-password',
      newPassword: 'new-password'
    });
    expect(fixture.componentInstance.saveMessageBottom)
      .toBe('Palavra-passe atualizada com sucesso');
    expect(fixture.componentInstance.currentPassword).toBe('');
    expect(fixture.componentInstance.newPassword).toBe('');
    expect(fixture.componentInstance.confirmNewPassword).toBe('');
  });

  it('não envia a alteração se as palavras-passe novas não coincidirem', () => {
    fixture.componentInstance.currentPassword = 'old-password';
    fixture.componentInstance.newPassword = 'new-password';
    fixture.componentInstance.confirmNewPassword = 'different-password';

    fixture.componentInstance.changePassword();

    expect(authService.changePassword).not.toHaveBeenCalled();
    expect(fixture.componentInstance.passwordErrorMessage)
      .toBe('As palavras-passe novas não coincidem.');
  });

  it('mostra erro quando a palavra-passe atual é incorreta', () => {
    authService.changePassword.and.returnValue(throwError(() => ({ status: 400 })));
    fixture.componentInstance.currentPassword = 'wrong-password';
    fixture.componentInstance.newPassword = 'new-password';
    fixture.componentInstance.confirmNewPassword = 'new-password';

    fixture.componentInstance.changePassword();

    expect(fixture.componentInstance.passwordErrorMessage)
      .toBe('A palavra-passe atual está incorreta ou a nova palavra-passe é inválida.');
    expect(fixture.componentInstance.saveMessageBottom).toBe('');
  });
});
