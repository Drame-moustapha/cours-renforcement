import { Component } from '@angular/core';
import { ChatComponent } from '../chat.component';

@Component({
  selector: 'app-messagerie', standalone: true, imports: [ChatComponent],
  template: `<div class="page"><h1>Messagerie</h1><p class="sub" style="margin-bottom:14px">Canaux par classe et conversations avec les élèves</p><app-chat /></div>`,
})
export class MessagerieComponent {}
