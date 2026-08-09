import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatabaseService } from '../core/database.service';
import { DataService, Alumno, Nota } from '../shared/data.service';

type TabId = 'notas' | 'alumnos';

/*
 * Página única del sistema (una sola ruta).
 * Resuelve el problema: "registrar las 3 pruebas de cada alumno y calcular
 * el promedio automáticamente". Cada alumno tiene una fila de notas con
 * prueba1, prueba2 y prueba3; el promedio es la suma dividida entre 3.
 */
@Component({
  selector: 'app-gestion',
  imports: [ReactiveFormsModule],
  templateUrl: './gestion.html',
})
export class Gestion {
  readonly db = inject(DatabaseService);
  private fb = inject(FormBuilder);
  private data = inject(DataService);

  // ---------------- Estado de la interfaz ----------------
  readonly tab = signal<TabId>('notas');
  readonly tabs: { id: TabId; label: string }[] = [
    { id: 'notas', label: 'Notas' },
    { id: 'alumnos', label: 'Alumnos' },
  ];
  readonly esActiva = (id: string) => this.tab() === id;

  readonly busqueda = signal('');
  readonly error = signal('');
  /** id en edición por entidad: 0 significa "creando nuevo". */
  readonly edicion = signal({ nota: 0, alumno: 0 });

  // ---------------- Datos cargados desde SQL ----------------
  readonly notas = signal<Nota[]>([]);
  readonly resumen = signal({ total: 0, promedio_general: 0, aprobados: 0, desaprobados: 0 });
  readonly alumnos = signal<Alumno[]>([]);

  /** Filtro en memoria para la lista de alumnos. */
  readonly filtrados = computed<Alumno[]>(() => {
    const q = this.busqueda().toLowerCase();
    return this.alumnos().filter((a) =>
      !q || `${a.codigo} ${a.apellidos} ${a.nombres}`.toLowerCase().includes(q));
  });

  /**
   * Alumnos que pueden recibir notas nuevas en el formulario:
   * los que aún no tienen notas, o el alumno de la nota que se está editando
   * (para que su opción siga disponible al actualizar).
   */
  readonly alumnosDisponibles = computed<Alumno[]>(() => {
    const editId = this.edicion().nota;
    const editAlumnoId = this.notas().find((n) => n.id === editId)?.alumno_id;
    const conNota = new Set(
      this.notas().filter((n) => n.id !== editId).map((n) => n.alumno_id));
    return this.alumnos().filter((a) => !conNota.has(a.id) || a.id === editAlumnoId);
  });

  // ---------------- Formularios ----------------
  readonly notaForm = this.fb.nonNullable.group({
    alumno_id: [0, Validators.required],
    prueba1: [0, [Validators.required, Validators.min(0), Validators.max(20)]],
    prueba2: [0, [Validators.required, Validators.min(0), Validators.max(20)]],
    prueba3: [0, [Validators.required, Validators.min(0), Validators.max(20)]],
  });
  readonly alumnoForm = this.fb.nonNullable.group({
    codigo: ['', Validators.required],
    nombres: ['', Validators.required],
    apellidos: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    this.recargarTodo();
  }

  /** Recarga las notas, su resumen y la lista de alumnos. */
  recargarTodo(): void {
    this.notas.set(this.data.notas(this.busqueda()));
    this.resumen.set(this.data.resumenNotas());
    this.alumnos.set(this.data.alumnos());
  }

  /** Maneja el cambio en el input de búsqueda. */
  onBusquedaInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.busqueda.set(target ? target.value : '');
    this.recargarTodo();
  }

  /** Cambia de pestaña limpiando búsqueda y errores. */
  cambiarTab(id: TabId): void {
    this.tab.set(id);
    this.busqueda.set('');
    this.error.set('');
    this.recargarTodo();
  }

  /** Borra todos los registros de la base y recarga la vista en blanco. */
  async resetear(): Promise<void> {
    if (confirm('¿Borrar todos los datos? Se eliminarán todos los registros.')) {
      await this.db.clear();
      this.tab.set('notas');
      this.busqueda.set('');
      this.error.set('');
      this.nuevaNota();
      this.nuevoAlumno();
      this.recargarTodo();
    }
  }

  // ---------------- Operaciones de Notas ----------------
  nuevaNota() {
    this.edicion.update((e) => ({ ...e, nota: 0 }));
    this.error.set('');
    this.notaForm.reset();
  }
  editarNota(n: Nota) {
    this.edicion.update((e) => ({ ...e, nota: n.id }));
    this.error.set('');
    this.notaForm.patchValue(n);
  }
  async guardarNota() {
    const v = this.notaForm.getRawValue();
    if (v.alumno_id === 0) return this.error.set('Seleccione un alumno.');
    if (this.notaForm.invalid) return this.error.set('Las notas deben estar entre 0 y 20.');
    if (this.data.existeNota(v.alumno_id, this.edicion().nota))
      return this.error.set('Ese alumno ya tiene notas registradas.');
    this.edicion().nota > 0
      ? await this.data.actualizarNota(this.edicion().nota, v)
      : await this.data.crearNota(v);
    this.nuevaNota();
    this.recargarTodo();
  }
  async eliminarNota(n: Nota) {
    if (confirm(`¿Eliminar las notas de ${n.alumno}?`)) {
      await this.data.eliminarNota(n.id);
      this.recargarTodo();
    }
  }

  // ---------------- Operaciones de Alumnos ----------------
  nuevoAlumno() {
    this.edicion.update((e) => ({ ...e, alumno: 0 }));
    this.error.set('');
    this.alumnoForm.reset();
  }
  editarAlumno(a: Alumno) {
    this.edicion.update((e) => ({ ...e, alumno: a.id }));
    this.error.set('');
    this.alumnoForm.patchValue(a);
  }
  async guardarAlumno() {
    const v = this.alumnoForm.getRawValue();
    if (this.alumnoForm.invalid) return this.error.set('Complete los campos con datos válidos.');
    try {
      this.edicion().alumno > 0
        ? await this.data.actualizarAlumno(this.edicion().alumno, v)
        : await this.data.crearAlumno(v);
    } catch {
      return this.error.set('No se pudo guardar: código o email ya existe.');
    }
    this.nuevoAlumno();
    this.recargarTodo();
  }
  async eliminarAlumno(a: Alumno) {
    if (!confirm(`¿Eliminar al alumno ${a.apellidos}, ${a.nombres}? Se borrarán sus notas.`)) return;
    await this.data.eliminarAlumno(a.id);
    this.recargarTodo();
  }
}
