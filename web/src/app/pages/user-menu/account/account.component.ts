import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [FormsModule, IconComponent],
  templateUrl: './account.component.html'
})
export class AccountComponent {
  readonly icons = icons;

  userEmail = '';
  userName = '';
  currentPassword = '';
  newPassword = '';
  confirmNewPassword = '';
  saveMessagetop = '';
  saveMessageBottom = '';
  errorMessage = '';
  passwordErrorMessage = '';
  isSaving = false;
  isChangingPassword = false;

  constructor(public readonly authService: AuthService) {
    this.userEmail = authService.currentUser?.userEmail ?? '';
    this.userName = authService.currentUser?.userName ?? '';
  }

  saveChanges(): void {
    if (!this.authService.currentUser || this.isSaving) {
      return;
    }

    const payload = {
      userEmail: this.userEmail.trim(),
      userName: this.userName.trim()
    };

    this.isSaving = true;
    this.errorMessage = '';
    this.saveMessagetop = '';

    this.authService.updateUserTop(payload).subscribe({
      next: (updatedUser) => {
        this.isSaving = false;
        this.userEmail = updatedUser.userEmail;
        this.userName = updatedUser.userName;
        this.saveMessagetop = 'Dados atualizados com sucesso';
      },
      error: (error: unknown) => {
        this.isSaving = false;
        if (typeof error === 'object' && error !== null && 'status' in error) {
          const status = error.status;
          if (status === 400) {
            this.errorMessage = 'Verifique o formato do email e o nome de utilizador.';
            return;
          }
          if (status === 401 || status === 403) {
            this.errorMessage = 'A sessão expirou. Inicie sessão novamente.';
            return;
          }
          if (status === 409) {
            this.errorMessage = 'Este email já está associado a outra conta.';
            return;
          }
        }
        this.errorMessage = 'Não foi possível guardar as alterações. Tente novamente.';
      }
    });
  }

  changePassword(): void {
    if (!this.authService.currentUser || this.isChangingPassword) {
      return;
    }

    this.passwordErrorMessage = '';
    this.saveMessageBottom = '';

    if (this.newPassword !== this.confirmNewPassword) {
      this.passwordErrorMessage = 'As palavras-passe novas não coincidem.';
      return;
    }

    this.isChangingPassword = true;
    this.authService.changePassword({
      currentPassword: this.currentPassword,
      newPassword: this.newPassword
    }).subscribe({
      next: () => {
        this.isChangingPassword = false;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmNewPassword = '';
        this.saveMessageBottom = 'Palavra-passe atualizada com sucesso';
      },
      error: (error: unknown) => {
        this.isChangingPassword = false;
        if (typeof error === 'object' && error !== null && 'status' in error) {
          const status = error.status;
          if (status === 400) {
            this.passwordErrorMessage = 'A palavra-passe atual está incorreta ou a nova palavra-passe é inválida.';
            return;
          }
          if (status === 401 || status === 403) {
            this.passwordErrorMessage = 'A sessão expirou. Inicie sessão novamente.';
            return;
          }
        }
        this.passwordErrorMessage = 'Não foi possível atualizar a palavra-passe. Tente novamente.';
      }
    });
  }
}