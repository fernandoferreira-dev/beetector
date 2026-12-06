import { Component } from '@angular/core';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './billing.component.html'
})
export class BillingComponent {
  readonly icons = icons;
}