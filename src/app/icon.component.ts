import { Component, Input, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICONS } from './icons';

/** <app-icon name="users" [size]="18" /> : l’icône hérite de la couleur du texte (currentColor). */
@Component({
  selector: 'app-icon', standalone: true,
  template: `<span class="i" [innerHTML]="html"></span>`,
  styles: [':host{display:inline-flex;flex:none;vertical-align:middle;line-height:0}.i{display:inline-flex}'],
})
export class IconComponent {
  private san = inject(DomSanitizer);
  html: SafeHtml = '';
  private _name = ''; private _size = 18;
  @Input({ required: true }) set name(n: string) { this._name = n; this.build(); }
  @Input() set size(s: number) { this._size = s; this.build(); }
  private build() {
    const body = ICONS[this._name] ?? '';
    this.html = this.san.bypassSecurityTrustHtml(`<svg width="${this._size}" height="${this._size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`);
  }
}
