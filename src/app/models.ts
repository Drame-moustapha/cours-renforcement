export const NIVEAUX = ['6 EME', '5 EME', '4 EME', '3 EME', 'Seconde', 'Première', 'Terminale'];
export const MOIS = ['Novembre', 'Décembre', 'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'];
export const MS = ['Nov', 'Déc', 'Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin'];
export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export type Role = 'admin' | 'prof' | 'student';
export interface Session { role: Role; refId: string; name: string; }
export interface Student { id: string; ident: string; prenom: string; nom: string; niveau: string; classe: string; tel: string; pay: number[]; }
export interface Teacher { id: string; ident: string; prenom: string; nom: string; tel: string; matieres: string[]; niveaux: string[]; }
export interface Slot { id: string; niveau: string; jour: string; deb: string; fin: string; matiere: string; salle: string; profId?: string; }
export interface Course { id: string; niveau: string; matiere: string; profId: string; profName: string; description: string; liens: { titre: string; url: string }[]; }
export interface Message { id: string; room: string; from: string; name: string; role: Role; text: string; ts: number; }
export interface Config { fees: Record<string, number>; info: string; waAdmin?: string; groups?: Record<string, string>; tpl?: string; }
export const DEFAULT_TPL = 'Bonjour, il reste {reste} à régler pour les cours de renforcement de {prenom} (mois en retard : {mois}). Merci !';
