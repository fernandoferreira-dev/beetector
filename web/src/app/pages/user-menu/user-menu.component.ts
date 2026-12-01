import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { AccountComponent } from './account.component';


const USER_MENU_SECTIONS = [
  { id: 'account', title: 'A Minha Conta', icon: '/assets/images/account.svg' },
  { id: 'orders', title: 'Histórico de Encomendas', icon: '/assets/images/package.svg' },
  { id: 'addresses', title: 'As Minhas Moradas', icon: '/assets/images/home.svg' },
  { id: 'billing', title: 'Email p/ Envio de Faturação', icon: '/assets/images/pencil.svg' },
  { id: 'apiaries', title: 'Apiários e Colmeias', icon: '/assets/images/apiary.svg' },
  { id: 'map', title: 'Mapa de colmeias', icon: '/assets/images/map.svg' }
] as const;

type UserMenuSection = (typeof USER_MENU_SECTIONS)[number];

@Component({
  selector: 'app-user-menu',
  standalone: true,
  imports: [RouterLink, AccountComponent],
  templateUrl: './user-menu.component.html'
})

export class UserMenuComponent {
  readonly menuSections = USER_MENU_SECTIONS;
  activeSection: UserMenuSection = USER_MENU_SECTIONS[0];

  constructor(
    public readonly authService: AuthService,
    private readonly router: Router
  ) {}

  selectSection(section: UserMenuSection): void {
    this.activeSection = section;
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigateByUrl('/landing-page');
  }
}
