import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-account',
  standalone: true,
  templateUrl: './account.component.html'
})
export class AccountComponent {
  constructor(public readonly authService: AuthService) {}

}