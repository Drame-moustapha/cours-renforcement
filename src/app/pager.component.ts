import { Component, computed, input, model } from '@angular/core';
import { IconComponent } from './icon.component';

/** Découpe une liste pour la page demandée (la page est ramenée dans les bornes). */
export const pageOf = <T,>(list: T[], page: number, size: number): T[] => {
  const n = Math.max(1, Math.ceil(list.length / size)), p = Math.min(Math.max(page, 1), n);
  return list.slice((p - 1) * size, p * size);
};

@Component({
  selector: 'app-pager', standalone: true, imports: [IconComponent],
  template: `
  @if (total() > 0) {
    <div class="pg">
      <span class="mut">{{ from() }}–{{ to() }} sur {{ total() }}</span>
      <label class="mut">Lignes par page
        <select (change)="setSize($event)">@for (n of sizes; track n) { <option [value]="n" [selected]="n === size()">{{ n }}</option> }</select></label>
      <nav aria-label="Pagination">
        <button class="pb" [disabled]="cur() === 1" (click)="go(cur() - 1)" aria-label="Page précédente"><app-icon name="chevron-left" [size]="16" /></button>
        @for (p of pages(); track $index) { @if (p === 0) { <span class="dots">…</span> } @else { <button class="pb" [class.on]="p === cur()" (click)="go(p)" [attr.aria-current]="p === cur() ? 'page' : null">{{ p }}</button> } }
        <button class="pb" [disabled]="cur() === count()" (click)="go(cur() + 1)" aria-label="Page suivante"><app-icon name="chevron-right" [size]="16" /></button>
      </nav>
    </div>
  }`,
  styles: [`
    .pg{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;justify-content:space-between;padding:12px 4px;font-size:.85rem}
    label{display:inline-flex;gap:8px;align-items:center}select{padding:5px 8px;font:inherit;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--tx)}
    nav{display:flex;gap:4px;align-items:center}.dots{color:var(--mut);padding:0 4px}
    .pb{min-width:34px;height:34px;display:inline-grid;place-items:center;border:1px solid var(--bd);background:var(--card);color:var(--tx);border-radius:9px;cursor:pointer;font:inherit;font-weight:600;font-variant-numeric:tabular-nums}
    .pb:hover:not(:disabled){background:var(--pri2)}.pb.on{background:var(--pri);border-color:var(--pri);color:#fff}.pb:disabled{opacity:.4;cursor:default}`],
})
export class PagerComponent {
  total = input.required<number>(); page = model(1); size = model(10); sizes = [10, 25, 50, 100];
  count = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
  cur = computed(() => Math.min(Math.max(this.page(), 1), this.count()));
  from = computed(() => (this.cur() - 1) * this.size() + 1);
  to = computed(() => Math.min(this.cur() * this.size(), this.total()));
  pages = computed(() => {
    const n = this.count(), c = this.cur(), a = [...new Set([1, n, c - 1, c, c + 1])].filter(x => x >= 1 && x <= n).sort((x, y) => x - y), out: number[] = [];
    a.forEach((p, i) => { if (i && p - a[i - 1] > 1) out.push(0); out.push(p); });
    return out;
  });
  go(p: number) { this.page.set(p); }
  setSize(e: Event) { this.size.set(+(e.target as HTMLSelectElement).value); this.page.set(1); }
}
