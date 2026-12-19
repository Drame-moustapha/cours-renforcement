const strip = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Clé de comparaison : sans accents, minuscules, sans espaces ni tirets. */
export const key = (t: string) => strip(t).toLowerCase().replace(/[\s\-–.]/g, '');
export const digits = (t: string) => t.replace(/\D/g, '');
/** Clé de connexion : un numéro de téléphone devient ses 9 derniers chiffres, sinon l’identifiant normalisé. */
export const loginKey = (t: string) => { const d = digits(t); return d.length >= 9 && /^[\d\s+().-]+$/.test(t) ? d.slice(-9) : key(t); };
const ini = (t: string) => (strip(t.trim()).match(/[A-Za-z]/)?.[0] ?? 'X').toUpperCase();
export const initiales = (prenom: string, nom: string) => ini(prenom) + ini(nom);
/** Élève : initiale du prénom + initiale du nom + numéro incrémenté (AC1, AC2, BS1…). */
export function nextIdent(prenom: string, nom: string, used: string[]) {
  const base = initiales(prenom, nom), u = new Set(used.map(key)); let k = 1;
  while (u.has(key(base + k))) k++;
  return base + k;
}
/** Professeur : initiale du prénom + initiale du nom + numéro de téléphone. */
export const profIdent = (prenom: string, nom: string, tel: string) => initiales(prenom, nom) + digits(tel);
export const sha256 = async (t: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
