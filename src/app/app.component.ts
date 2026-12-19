import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Store } from './store.service';

@Component({
  selector: 'app-root', standalone: true, imports: [RouterOutlet],
  template: `<router-outlet />@if (s.toast(); as t) { <div class="toast" [class.err]="t.k === 'err'" role="status">{{ t.t }}</div> }`,
})
export class AppComponent { s = inject(Store); }
