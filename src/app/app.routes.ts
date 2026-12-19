import { Routes } from '@angular/router';
import { guard } from './guards';

export const routes: Routes = [
  { path: 'connexion', loadComponent: () => import('./pages/login.component').then(m => m.LoginComponent) },
  { path: 'eleve', canActivate: [guard(['student'])], loadComponent: () => import('./pages/portal.component').then(m => m.PortalComponent) },
  { path: 'prof', canActivate: [guard(['prof'])], loadComponent: () => import('./pages/prof.component').then(m => m.ProfComponent) },
  {
    path: '', canActivate: [guard(['admin'])], loadComponent: () => import('./shell.component').then(m => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tableau-de-bord' },
      { path: 'tableau-de-bord', loadComponent: () => import('./pages/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'statistiques', loadComponent: () => import('./pages/statistiques.component').then(m => m.StatistiquesComponent) },
      { path: 'eleves', loadComponent: () => import('./pages/students.component').then(m => m.StudentsComponent) },
      { path: 'professeurs', loadComponent: () => import('./pages/profs.component').then(m => m.ProfsComponent) },
      { path: 'cours', loadComponent: () => import('./pages/cours.component').then(m => m.CoursComponent) },
      { path: 'messagerie', loadComponent: () => import('./pages/messagerie.component').then(m => m.MessagerieComponent) },
      { path: 'paiements', loadComponent: () => import('./pages/payments.component').then(m => m.PaymentsComponent) },
      { path: 'impayes', loadComponent: () => import('./pages/more.pages').then(m => m.UnpaidComponent) },
      { path: 'emploi-du-temps', loadComponent: () => import('./pages/more.pages').then(m => m.ScheduleComponent) },
      { path: 'parametres', loadComponent: () => import('./pages/more.pages').then(m => m.SettingsComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];
