import { Component, Input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import type { IconifyIcon } from '@iconify/types';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      aria-hidden="true"
      focusable="false"
      [attr.viewBox]="viewBox"
      [innerHTML]="iconBody">
    </svg>
  `,
  styles: [`
    :host {
      display: inline-flex;
      flex: none;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `]
})
export class IconComponent {
  private iconData!: IconifyIcon;
  iconBody: SafeHtml = '';

  constructor(private readonly sanitizer: DomSanitizer) {}

  @Input({ required: true })
  set icon(icon: IconifyIcon) {
    this.iconData = icon;
    this.iconBody = this.sanitizer.bypassSecurityTrustHtml(icon.body);
  }

  get viewBox(): string {
    return `0 0 ${this.iconData.width ?? 24} ${this.iconData.height ?? 24}`;
  }
}
