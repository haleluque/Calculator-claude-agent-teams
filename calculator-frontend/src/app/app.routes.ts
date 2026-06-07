import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/calculator/calculator.component').then(
        (m) => m.CalculatorComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
