import { Component } from '@angular/core';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './map.component.html'
})
export class MapComponent {
  readonly icons = icons;
}