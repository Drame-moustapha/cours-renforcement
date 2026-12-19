import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './auth.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-shell', standalone: true, imports: [IconComponent, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <button class="burger btn" (click)="open.set(!open())" aria-label="Menu"><app-icon name="menu" [size]="20" /></button>
  <nav [class.on]="open()">
    <div class="brand"><span class="logo"><app-icon name="book-open" [size]="22" /></span><div><b>Cours de renforcement</b><small>Année 2026-2027</small></div></div>
    <div class="links">@for (n of nav; track n.p) { <a [routerLink]="n.p" routerLinkActive="act" (click)="open.set(false)"><app-icon [name]="n.i" [size]="18" />{{ n.t }}</a> }</div>
    <div class="me"><span class="av">{{ ini() }}</span><div><b>{{ a.session()?.name }}</b><small>Administrateur</small></div></div>
    <button class="out" (click)="logout()"><app-icon name="log-out" [size]="16" /> Se déconnecter</button>
  </nav>
  <main>
    <header class="top"><span class="crumb">Cours de renforcement <b>/ {{ title() }}</b></span><span class="date">{{ today }}</span></header>
    <router-outlet />
  </main>`,
  styles: [`
    nav{position:fixed;inset:0 auto 0 0;width:250px;background:linear-gradient(180deg,var(--sb),#06201a);padding:20px 14px;display:flex;flex-direction:column;gap:14px;z-index:10;transition:transform .2s;color:#fff}
    .brand{display:flex;gap:10px;align-items:center;padding:4px 6px 16px;border-bottom:1px solid #ffffff1c}
    .logo{width:40px;height:40px;border-radius:12px;background:var(--gold);display:grid;place-items:center;font-size:1.2rem}
    .brand b{display:block;font:700 .98rem 'Bricolage Grotesque',sans-serif;line-height:1.15}.brand small{color:#9fc3b2}
    .links{display:flex;flex-direction:column;gap:3px;overflow:auto}
    .links a{color:#bfd6cb;text-decoration:none;padding:10px 12px;border-radius:10px;display:flex;gap:10px;align-items:center;font-weight:500;border-left:3px solid transparent}
    .links a:hover{background:#ffffff10}.links a.act{background:#ffffff1c;color:#fff;border-left-color:var(--gold)}
    .me{margin-top:auto;display:flex;gap:10px;align-items:center;padding:10px;border-radius:12px;background:#ffffff10}
    .av{width:36px;height:36px;border-radius:50%;background:var(--gold);color:#0a3426;display:grid;place-items:center;font-weight:700}
    .me b{display:block;font-size:.88rem;line-height:1.2}.me small{color:#9fc3b2}
    .out{display:flex;gap:8px;align-items:center;justify-content:center;background:none;border:1px solid #ffffff30;color:#e4f1ea;border-radius:10px;padding:9px;cursor:pointer;font:inherit}.out:hover{background:#ffffff14}
    .top{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;padding:12px 26px;background:color-mix(in srgb,var(--bg) 85%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--bd)}
    .crumb{color:var(--mut);font-size:.88rem}.crumb b{color:var(--tx)}.date{color:var(--mut);font-size:.85rem;text-transform:capitalize}
    main{margin-left:250px;min-height:100vh}.burger{display:none;position:fixed;top:10px;left:10px;z-index:20}
    @media(max-width:820px){nav{transform:translateX(-100%)}nav.on{transform:none}main{margin-left:0;padding-top:52px}.burger{display:block}}`],
})
export class ShellComponent {
  open = signal(false); a = inject(Auth); private r = inject(Router);
  today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  private url = toSignal(this.r.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.r.url)), { initialValue: this.r.url });
  title = computed(() => this.nav.find(n => this.url().includes(n.p))?.t ?? '');
  ini = computed(() => (this.a.session()?.name ?? '?').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase());
  async logout() { await this.a.logout(); this.r.navigateByUrl('/connexion'); }
  nav = [
    { p: 'tableau-de-bord', i: 'layout', t: 'Tableau de bord' }, { p: 'statistiques', i: 'pie', t: 'Statistiques' }, { p: 'eleves', i: 'graduation', t: 'Élèves' }, { p: 'professeurs', i: 'briefcase', t: 'Professeurs' }, { p: 'cours', i: 'book-open', t: 'Cours' },
    { p: 'paiements', i: 'card', t: 'Paiements' }, { p: 'impayes', i: 'alert', t: 'Impayés' },
    { p: 'emploi-du-temps', i: 'calendar', t: 'Emploi du temps' }, { p: 'messagerie', i: 'message', t: 'Messagerie' }, { p: 'parametres', i: 'settings', t: 'Paramètres' },
  ];
}
