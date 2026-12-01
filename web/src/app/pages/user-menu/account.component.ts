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

  constructor(public readonly authService: AuthService) {
    this.userEmail = authService.currentUser?.userEmail ?? '';
    this.userName = authService.currentUser?.userName ?? '';
  }

  saveChanges(): void {
    const currentUser = this.authService.currentUser;
    if (!currentUser) {
      return;
    }

    this.authService.currentUser = {
      ...currentUser,
      userEmail: this.userEmail.trim(),
      userName: this.userName.trim()
    };
    this.saveMessage = 'Dados atualizados na sessão';
  }
}