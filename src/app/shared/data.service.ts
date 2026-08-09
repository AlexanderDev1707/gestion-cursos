import { Injectable } from '@angular/core';
import { DatabaseService } from '../core/database.service';

// ============================================================================
// Modelos (interfaces de las tablas de la base de datos)
// ============================================================================

/** Alumno: estudiante registrado en el sistema. */
export interface Alumno {
  id: number; codigo: string; nombres: string; apellidos: string; email: string;
}

/** Nota: las 3 pruebas de un alumno. promedio y condicion los calculan triggers. */
export interface Nota {
  id: number; alumno_id: number;
  prueba1: number; prueba2: number; prueba3: number;
  promedio: number; condicion: string;
  alumno?: string; codigo?: string;
}

// ============================================================================
// Capa de acceso a datos: TODAS las consultas SQL del sistema en un solo
// servicio, agrupadas por tabla. Mantiene el código corto y fácil de seguir.
// ============================================================================
@Injectable({ providedIn: 'root' })
export class DataService {
  constructor(private db: DatabaseService) {}

  // ------------------------------ ALUMNO -----------------------------------
  alumnos() { return this.db.query<Alumno>('SELECT * FROM alumno ORDER BY apellidos, nombres'); }
  crearAlumno(a: Omit<Alumno, 'id'>) {
    return this.db.execute(
      'INSERT INTO alumno (codigo, nombres, apellidos, email) VALUES (?, ?, ?, ?)',
      [a.codigo, a.nombres, a.apellidos, a.email]);
  }
  actualizarAlumno(id: number, a: Omit<Alumno, 'id'>) {
    return this.db.execute(
      'UPDATE alumno SET codigo = ?, nombres = ?, apellidos = ?, email = ? WHERE id = ?',
      [a.codigo, a.nombres, a.apellidos, a.email, id]);
  }
  eliminarAlumno(id: number) { return this.db.execute('DELETE FROM alumno WHERE id = ?', [id]); }

  // ------------------------------ NOTA -------------------------------------
  /** Lista notas con el nombre del alumno (JOIN), filtrada por nombre o código. */
  notas(busqueda = '') {
    const like = `%${busqueda}%`;
    return this.db.query<Nota>(
      `SELECT n.*, a.nombres || ' ' || a.apellidos AS alumno, a.codigo AS codigo
         FROM nota n
         JOIN alumno a ON a.id = n.alumno_id
        ${busqueda ? 'WHERE a.nombres LIKE ? OR a.apellidos LIKE ? OR a.codigo LIKE ?' : ''}
        ORDER BY a.apellidos, a.nombres`,
      busqueda ? [like, like, like] : []);
  }
  /** ¿El alumno ya tiene notas registradas? (evita duplicados). */
  existeNota(alumno_id: number, excluirId = 0) {
    const [r] = this.db.query<{ n: number }>(
      'SELECT COUNT(*) AS n FROM nota WHERE alumno_id = ? AND id != ?',
      [alumno_id, excluirId]);
    return (r?.n ?? 0) > 0;
  }
  crearNota(n: Omit<Nota, 'id' | 'promedio' | 'condicion' | 'alumno' | 'codigo'>) {
    return this.db.execute(
      'INSERT INTO nota (alumno_id, prueba1, prueba2, prueba3) VALUES (?, ?, ?, ?)',
      [n.alumno_id, n.prueba1, n.prueba2, n.prueba3]);
  }
  actualizarNota(id: number, n: Omit<Nota, 'id' | 'promedio' | 'condicion' | 'alumno' | 'codigo'>) {
    return this.db.execute(
      'UPDATE nota SET alumno_id = ?, prueba1 = ?, prueba2 = ?, prueba3 = ? WHERE id = ?',
      [n.alumno_id, n.prueba1, n.prueba2, n.prueba3, id]);
  }
  eliminarNota(id: number) { return this.db.execute('DELETE FROM nota WHERE id = ?', [id]); }

  /** Resumen agregado: totales, promedio general y aprobados/desaprobados. */
  resumenNotas() {
    const [r] = this.db.query<{ total: number; promedio_general: number; aprobados: number; desaprobados: number }>(
      `SELECT COUNT(*) AS total,
              ROUND(AVG(promedio), 2) AS promedio_general,
              SUM(CASE WHEN condicion = 'Aprobado' THEN 1 ELSE 0 END) AS aprobados,
              SUM(CASE WHEN condicion = 'Desaprobado' THEN 1 ELSE 0 END) AS desaprobados
         FROM nota`);
    return r ?? { total: 0, promedio_general: 0, aprobados: 0, desaprobados: 0 };
  }
}
