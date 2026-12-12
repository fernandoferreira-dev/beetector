import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../icon.component';
import { icons } from '../../icons';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  readonly beeIcon = icons.bee;

  constructor(
    public readonly authService: AuthService,
    private readonly router: Router
  ) {}

  logout(): void {
    this.authService.logout();
    void this.router.navigateByUrl('/landing-page');
  }
}
