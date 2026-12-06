import { Component } from '@angular/core';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './order.component.html'
})
export class OrderComponent {
  readonly icons = icons;
}