import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../auth.service';
import { Remote } from '../remote.service';
import { IconComponent } from '../icon.component';

@Component({
  selector: 'app-login', standalone: true, imports: [IconComponent, FormsModule],
  template: `
  <div class="wrap">
    <section class="hero">
      <div class="brand"><span class="logo"><app-icon name="book-open" [size]="24" /></span>Cours de renforcement <small>Sékou Sylla · 2026-2027</small></div>
      <div>
        <h1>Le suivi de vos cours de renforcement, <em>simple et clair</em>.</h1>
        <p class="lead">Une plateforme unique pour gérer les élèves par niveau, suivre les paiements mois par mois, organiser l’emploi du temps et tenir chacun informé : l’administrateur pilote, les professeurs enseignent, les élèves consultent leur situation.</p>
      </div>
      <div class="feat">
        <div class="f"><span class="i"><app-icon name="bar-chart" [size]="20" /></span><b>Tableau de bord</b><span>Encaissements, impayés et taux de recouvrement en graphiques.</span></div>
        <div class="f"><span class="i"><app-icon name="graduation" [size]="20" /></span><b>Élèves par niveau</b><span>De la 6ème à la Terminale, chacun avec son identifiant personnel.</span></div>
        <div class="f"><span class="i"><app-icon name="card" [size]="20" /></span><b>Paiements mensuels</b><span>De novembre à juin : mois payés, partiels et impayés d’un coup d’œil.</span></div>
        <div class="f"><span class="i"><app-icon name="calendar" [size]="20" /></span><b>Emploi du temps</b><span>Les cours par niveau, avec le professeur et la salle.</span></div>
      </div>
      <div class="roles"><span><app-icon name="shield" [size]="15" /> Administrateur : gère tout</span><span><app-icon name="briefcase" [size]="15" /> Professeur : ses élèves et ses cours</span><span><app-icon name="graduation" [size]="15" /> Élève : ses paiements et son planning</span></div>
    </section>
    <section class="side">
      <div class="box">
        <h2>Connexion</h2>
        <p class="mut" style="margin:4px 0 18px">Entrez votre identifiant pour accéder à votre espace.</p>
        <label for="id">Identifiant ou numéro de téléphone</label>
        <input id="id" autocomplete="username" [(ngModel)]="id" (keyup.enter)="go()" placeholder="Ex : AC1 ou 77 123 45 67">
        @if (err) { <p class="err">{{ err }}</p> }
        <button class="btn p go" [disabled]="busy" (click)="go()">{{ busy ? 'Connexion…' : 'Se connecter' }}</button>
        <ul class="help"><li><b>Élève</b> : identifiant (initiales + numéro, ex. AC1) ou téléphone</li><li><b>Professeur</b> : initiales + téléphone, ex. SS771599784</li></ul>
        @if (!remote.enabled) { <p class="mut small">Mode local : les données restent dans ce navigateur.</p> }
      </div>
    </section>
  </div>`,
  styles: [`
    .wrap{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);min-height:100vh}
    .hero{position:relative;overflow:hidden;color:#fff;padding:44px clamp(22px,5vw,72px);display:flex;flex-direction:column;justify-content:space-between;gap:28px;
      background:radial-gradient(900px 520px at 90% -10%,#1d8a63 0%,transparent 60%),radial-gradient(700px 500px at -10% 110%,#e8b13d30 0%,transparent 55%),linear-gradient(160deg,#0b3a2b,#08281e)}
    .hero::before{content:'';position:absolute;inset:0;background-image:linear-gradient(#ffffff0b 1px,transparent 1px),linear-gradient(90deg,#ffffff0b 1px,transparent 1px);background-size:44px 44px;-webkit-mask-image:linear-gradient(#000,transparent 85%);mask-image:linear-gradient(#000,transparent 85%)}
    .hero>*{position:relative}
    .brand{display:flex;align-items:center;gap:12px;font:700 1.1rem 'Bricolage Grotesque',sans-serif;flex-wrap:wrap}.brand small{font:400 .85rem 'Public Sans',sans-serif;color:#a9cdbb}
    .logo{width:44px;height:44px;border-radius:13px;background:var(--gold);display:grid;place-items:center;font-size:1.35rem}
    h1{color:#fff;font-size:clamp(1.9rem,3.6vw,3.1rem);line-height:1.08;max-width:15em}h1 em{font-style:normal;color:var(--gold)}
    .lead{color:#cfe3d8;max-width:38em;font-size:1.05rem;margin:16px 0 0}
    .feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}
    .f{background:#ffffff10;border:1px solid #ffffff20;border-radius:14px;padding:14px 16px}.f .i{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:10px;background:#ffffff14;color:var(--gold)}
    .f b{display:block;margin:4px 0 2px;font-family:'Bricolage Grotesque',sans-serif}.f span:last-child{color:#b6d2c4;font-size:.88rem}
    .roles{display:flex;gap:8px;flex-wrap:wrap}.roles span{display:inline-flex;align-items:center;gap:7px;border:1px solid #ffffff30;border-radius:999px;padding:6px 14px;font-size:.84rem;color:#e4f1ea}
    .side{display:grid;place-items:center;padding:28px;background:var(--bg)}
    .box{width:100%;max-width:410px;background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:28px;box-shadow:var(--sh)}
    .box h2{font-size:1.5rem}.box label{display:block;font-size:.8rem;font-weight:600;color:var(--mut);margin-bottom:5px}.box input{width:100%}
    .go{width:100%;margin-top:14px;padding:12px}.err{color:var(--not);margin:10px 0 0;font-size:.9rem}
    .help{margin:16px 0 0;padding:12px 14px 12px 30px;background:var(--pri2);border-radius:12px;font-size:.82rem;color:var(--tx)}
    .demo{border-top:1px dashed var(--bd);margin-top:18px;padding-top:14px;font-size:.85rem}.small{font-size:.78rem;margin:10px 0 0}
    @media(max-width:900px){.wrap{grid-template-columns:1fr}.hero{padding:28px 20px}}`],
})
export class LoginComponent {
  a = inject(Auth); remote = inject(Remote); private r = inject(Router);
  id = ''; err = ''; busy = false;
  async go() {
    this.busy = true; this.err = await this.a.login(this.id); this.busy = false;
    if (!this.err) this.r.navigateByUrl(this.a.home());
  }
}
