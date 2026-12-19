import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DEFAULT_TPL, JOURS, MOIS, MS, NIVEAUX } from '../models';
import { Auth } from '../auth.service';
import { Remote } from '../remote.service';
import { PagerComponent, pageOf } from '../pager.component';
import { ExcelService } from '../excel.service';
import { Store, uid } from '../store.service';
import { IconComponent } from '../icon.component';

@Component({
  selector: 'app-unpaid', standalone: true, imports: [IconComponent, FormsModule, PagerComponent],
  template: `
  <div class="page"><h1>Impayés et relances</h1>
    <div class="bar" style="margin-top:10px"><select [ngModel]="niv()" (ngModelChange)="niv.set($event)"><option value="all">Tous les niveaux</option>@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select>
      <span class="mut">{{ list().length }} élève(s) avec un reste à payer</span></div>
    <div class="tw"><table><thead><tr><th class="l">Élève</th><th>Niveau</th><th class="l">Mois en retard</th><th>Reste</th><th></th></tr></thead>
      <tbody>@for (x of paged(); track x.id) {
        <tr><td class="l"><b>{{ x.prenom }}</b> {{ x.nom }}</td><td>{{ x.niveau }}</td>
          <td class="l" style="white-space:normal">@for (m of MS; track $index) { @if (s.status(x, $index)) { <span class="m s{{ s.status(x, $index) }}" style="min-width:0;margin:1px;display:inline-block">{{ m }}</span> } }</td>
          <td><b>{{ s.fmt(s.rest(x)) }}</b></td>
          <td>@if (x.tel) { <a class="btn wa" [href]="s.wa(x)" target="_blank" rel="noopener"><app-icon name="message-circle" [size]="15" /> Relancer</a> }</td></tr>
      }</tbody></table>
      @if (!list().length) { <div class="emp">Aucun impayé</div> }
    </div>
    <app-pager [total]="list().length" [(page)]="page" [(size)]="size" /></div>`,
})
export class UnpaidComponent {
  s = inject(Store); N = NIVEAUX; MS = MS; niv = signal('all');
  page = signal(1); size = signal(10); paged = computed(() => pageOf(this.list(), this.page(), this.size()));
  list = computed(() => this.s.students().filter(x => (this.niv() === 'all' || x.niveau === this.niv()) && this.s.rest(x) > 0).sort((a, b) => this.s.rest(b) - this.s.rest(a)));
}

@Component({
  selector: 'app-schedule', standalone: true, imports: [IconComponent, FormsModule],
  template: `
  <div class="page"><h1>Emploi du temps</h1>
    <div class="bar" style="margin-top:10px"><select [ngModel]="niv()" (ngModelChange)="niv.set($event)">@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select>
      <button class="btn p" (click)="add()">+ Ajouter un cours</button></div>
    <div class="grid2">@for (j of days(); track j.jour) {
      <div class="card"><h3>{{ j.jour }}</h3>@for (x of j.items; track x.id) {
        <div class="sl"><span><b>{{ x.deb }}–{{ x.fin }}</b> · {{ x.matiere }}<span class="mut"> {{ pn(x.profId) }}</span></span><span class="mut">{{ x.salle }} <button class="ic" (click)="del(x.id)" aria-label="Supprimer"><app-icon name="trash" [size]="16" /></button></span></div> }</div>
    } @empty { <div class="card emp">Aucun cours programmé pour {{ niv() }}.</div> }</div>
  </div>
  @if (f) { <div class="ov" (click)="f = null"><div class="md" (click)="$event.stopPropagation()"><h2>Nouveau cours · {{ f.niveau }}</h2>
    <label>Jour</label><select [(ngModel)]="f.jour">@for (j of J; track j) { <option>{{ j }}</option> }</select>
    <label>Début</label><input type="time" [(ngModel)]="f.deb"><label>Fin</label><input type="time" [(ngModel)]="f.fin">
    <label>Professeur</label><select [(ngModel)]="f.profId"><option value="">— Non attribué —</option>@for (t of s.teachers(); track t.id) { <option [value]="t.id">{{ t.prenom }} {{ t.nom }}</option> }</select><label>Matière</label><input [(ngModel)]="f.matiere" placeholder="Mathématiques"><label>Salle ou remarque</label><input [(ngModel)]="f.salle">
    <div class="row"><button class="btn" (click)="f = null">Annuler</button><button class="btn p" (click)="save()">Ajouter</button></div></div></div> }`,
})
export class ScheduleComponent {
  s = inject(Store); N = NIVEAUX; J = JOURS; niv = signal('Seconde');
  f: { id: string; niveau: string; jour: string; deb: string; fin: string; matiere: string; salle: string; profId: string } | null = null;
  pn(id?: string) { const t = this.s.teachers().find(x => x.id === id); return t ? '· ' + t.prenom + ' ' + t.nom : ''; }
  days = computed(() => JOURS.map(jour => ({ jour, items: this.s.slots().filter(x => x.niveau === this.niv() && x.jour === jour).sort((a, b) => a.deb.localeCompare(b.deb)) })).filter(d => d.items.length));
  add() { this.f = { id: uid(), niveau: this.niv(), jour: 'Lundi', deb: '16:00', fin: '18:00', matiere: '', salle: '', profId: '' }; }
  save() { if (this.f?.matiere.trim()) { this.s.addSlot({ ...this.f }); this.f = null; } }
  del(id: string) { this.s.delSlot(id); }
}

@Component({
  selector: 'app-settings', standalone: true, imports: [IconComponent, FormsModule],
  template: `
  <div class="page"><h1>Paramètres</h1>
    <div class="grid2" style="margin-top:12px">
      <div class="card"><h3>Tarif mensuel par niveau (FCFA)</h3>@for (n of N; track n) {
        <div class="sl"><span>{{ n }}</span><input type="number" min="1" style="width:120px" [ngModel]="s.fee(n)" (ngModelChange)="setFee(n, $event)"></div> }</div>
      <div class="card"><h3>Annonce affichée dans l’espace élève</h3>
        <textarea style="width:100%;height:120px" [ngModel]="s.cfg().info" (ngModelChange)="setInfo($event)" placeholder="Ex : paiement avant le 10 de chaque mois."></textarea></div>
      <div class="card"><h3 class="mi"><app-icon name="message-circle" [size]="18" /> WhatsApp</h3>
        <label class="mut">Numéro de l’administration (ex. 221771599784)</label><input style="width:100%" [(ngModel)]="w.admin">
        <label class="mut" style="display:block;margin-top:8px">Message de relance : {{ '{' }}prenom{{ '}' }} {{ '{' }}nom{{ '}' }} {{ '{' }}reste{{ '}' }} {{ '{' }}mois{{ '}' }}</label>
        <textarea style="width:100%;height:80px" [(ngModel)]="w.tpl"></textarea>
        <label class="mut" style="display:block;margin-top:8px">Liens d’invitation des groupes WhatsApp</label>
        @for (n of N; track n) { <div class="sl"><span style="width:90px">{{ n }}</span><input style="flex:1" placeholder="https://chat.whatsapp.com/…" [(ngModel)]="w.groups[n]"></div> }
        <div class="row"><button class="btn p" (click)="saveWa()">Enregistrer</button></div></div>
      <div class="card"><h3>Base de données Excel</h3>
        <p class="mut">Même structure que votre fichier : un onglet par niveau, avec Prenom, Nom, Téléphone ou Classe, puis Novembre → Juin.</p>
        <div class="bar"><button class="btn p" (click)="xl.export()">Exporter en Excel (.xlsx)</button></div>
        <label class="mut" style="display:block;margin-top:8px"><input type="checkbox" [(ngModel)]="ok"> Je confirme remplacer toute la base actuelle</label>
        <div class="bar" style="margin-top:8px"><input type="file" accept=".xlsx,.xls" [disabled]="!ok" (change)="imp($event)"></div>
        @if (msg) { <p style="color:var(--okt)">{{ msg }}</p> }</div>
      @if (remote.enabled) { <div class="card"><h3>Base en ligne (Firebase)</h3>
        <p class="mut">1) Envoyez la base du fichier Excel. 2) Créez les comptes de connexion des élèves et des professeurs.</p>
        <div class="bar"><button class="btn" (click)="seed()">Envoyer la base initiale</button><button class="btn p" (click)="sync()">Créer les comptes</button></div>
        @if (fbMsg) { <p style="color:var(--okt)">{{ fbMsg }}</p> }</div> }
      <div class="card"><h3>Sauvegarde</h3><p class="mut">Les données sont stockées dans ce navigateur. Exportez-les régulièrement.</p>
        <button class="btn" (click)="csv()">Exporter en CSV</button></div>
    </div></div>`,
})
export class SettingsComponent {
  s = inject(Store); xl = inject(ExcelService); a = inject(Auth); remote = inject(Remote); N = NIVEAUX; ok = false; msg = ''; fbMsg = '';
  w = { admin: this.s.cfg().waAdmin ?? '', tpl: this.s.cfg().tpl ?? DEFAULT_TPL, groups: { ...(this.s.cfg().groups ?? {}) } as Record<string, string> };
  saveWa() { this.s.setCfg({ ...this.s.cfg(), waAdmin: this.w.admin.trim(), tpl: this.w.tpl, groups: this.w.groups }); this.s.notify('Réglages WhatsApp enregistrés'); }
  async seed() { this.fbMsg = 'Envoi en cours…'; try { await this.s.seedRemote(); this.fbMsg = 'Base initiale envoyée vers Firebase.'; } catch { this.fbMsg = 'Échec : vérifiez la configuration et les règles Firestore.'; } }
  async sync() { this.fbMsg = await this.a.syncAccounts(x => (this.fbMsg = x)); }
  setFee(n: string, v: number) { const c = this.s.cfg(); this.s.setCfg({ ...c, fees: { ...c.fees, [n]: Math.max(Number(v) || 5000, 1) } }); }
  setInfo(v: string) { this.s.setCfg({ ...this.s.cfg(), info: v }); }
  csv() {
    const rows = [['Niveau', 'Prenom', 'Nom', 'Classe', 'Téléphone', ...MOIS], ...this.s.students().map(x => [x.niveau, x.prenom, x.nom, x.classe, x.tel, ...MOIS.map((_, i) => String(this.s.amt(x, i)))])];
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'cours-renforcement.csv'; a.click();
  }
  async imp(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0]; if (!file) return;
    try { const n = await this.xl.import(file); this.msg = n ? `${n} élève(s) importé(s).` : 'Aucun onglet reconnu (6 EME, 5 EME, 4 EME, 3 EME, Seconde, Première, Terminale).'; }
    catch { this.msg = 'Fichier illisible.'; }
    this.ok = false;
  }
}
