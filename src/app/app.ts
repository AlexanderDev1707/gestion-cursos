import { Component, inject } from '@angular/core';
import { Gestion } from './features/gestion';
import { DatabaseService } from './core/database.service';

@Component({
  selector: 'app-root',
  imports: [Gestion],
  template: `
    @if (db.ready()) {
      <app-gestion />
    } @else {
      <main class="flex min-h-screen flex-col items-center justify-center bg-slate-100 text-slate-600">
        <p class="text-lg font-semibold text-slate-700">Cargando base de datos...</p>
        <p class="mt-1 text-sm text-slate-400">Inicializando SQLite WebAssembly</p>
      </main>
    }
  `,
})
export class App {
  readonly db = inject(DatabaseService);

  constructor() {
    // Inicializa la base de datos SQLite (motor WebAssembly) al arrancar.
    void this.db.init();
  }
}
