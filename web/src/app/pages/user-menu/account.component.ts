import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './account.component.html'
})
export class AccountComponent {
  userEmail = '';
  userName = '';
  saveMessage = '';
  errorMessage = '';
  isSaving = false;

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
    this.saveMessage = '';

    this.authService.updateUser(payload).subscribe({
      next: (updatedUser) => {
        this.isSaving = false;
        this.userEmail = updatedUser.userEmail;
        this.userName = updatedUser.userName;
        this.saveMessage = 'Dados atualizados com sucesso';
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
}