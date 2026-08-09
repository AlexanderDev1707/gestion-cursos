import { Injectable, signal } from '@angular/core';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';

/**
 * Servicio de base de datos.
 * ---------------------------------------------------------------------
 * Ejecuta SQLite REAL dentro del navegador: el motor está compilado a
 * WebAssembly (sql.js) y se carga desde assets/db/sql-wasm.wasm.
 * La base de datos se persiste en IndexedDB para que los datos no se
 * pierdan al recargar la página. No existe servidor ni backend.
 */
@Injectable({ providedIn: 'root' })
export class DatabaseService {
  /** Se vuelve true cuando la base está inicializada y lista para usarse. */
  readonly ready = signal(false);

  private sql!: SqlJsStatic;
  private db!: Database;

  private readonly DB_KEY = 'gestion_cursos_db';
  private readonly SCHEMA_VERSION = 2;
  private idbConnection: Promise<IDBDatabase> | null = null;

  /** Inicializa el motor SQL, carga la copia guardada o crea la base desde los scripts. */
  async init(): Promise<void> {
    // Carga el motor WebAssembly desde los assets de la aplicación.
    this.sql = await initSqlJs({ locateFile: () => 'assets/db/sql-wasm.wasm' });

    // Si ya existe una base guardada en IndexedDB, se reutiliza.
    const saved = await this.readFromIndexedDB();
    this.db = saved
      ? new this.sql.Database(saved)
      : new this.sql.Database();

    this.db.run('PRAGMA foreign_keys = ON;');

    // Primera ejecución, o versión de esquema distinta (esquema cambiado):
    // se descarta lo guardado y se recrea el esquema con datos de ejemplo.
    const versionOk = saved ? (this.userVersion() === this.SCHEMA_VERSION) : false;
    if (!versionOk) {
      this.db.close();
      this.db = new this.sql.Database();
      this.db.run('PRAGMA foreign_keys = ON;');
      await this.applyScripts();
      await this.persist();
    }

    this.ready.set(true);
  }

  /** Versión del esquema de la base cargada (PRAGMA user_version). */
  private userVersion(): number {
    return this.query<{ user_version: number }>('PRAGMA user_version')[0]?.user_version ?? 0;
  }

  /** Ejecuta una consulta SELECT y devuelve filas como objetos tipados. */
  query<T>(sql: string, params: any[] = []): T[] {
    const result = this.db.exec(sql, params);
    if (result.length === 0) return [];
    const { columns, values } = result[0];
    return values.map((row) =>
      Object.fromEntries(columns.map((c, i) => [c, row[i]])) as unknown as T
    );
  }

  /** Ejecuta una sentencia de escritura (INSERT/UPDATE/DELETE) y guarda los cambios. */
  async execute(sql: string, params: any[] = []): Promise<void> {
    this.db.run(sql, params);
    await this.persist();
  }

  /** Devuelve el id autogenerado de la última fila insertada. */
  lastInsertId(): number {
    return this.query<{ id: number }>('SELECT last_insert_rowid() AS id')[0]?.id ?? 0;
  }

  /** Borra todos los registros de todas las tablas (mantiene el esquema). */
  async clear(): Promise<void> {
    this.db.run('DELETE FROM nota;');
    this.db.run('DELETE FROM alumno;');
    await this.persist();
  }

  /** Borra la base guardada y recrea el esquema con datos de ejemplo. */
  async reset(): Promise<void> {
    await this.deleteFromIndexedDB();
    this.db = new this.sql.Database();
    this.db.run('PRAGMA foreign_keys = ON;');
    await this.applyScripts();
    await this.persist();
  }

  /** Ejecuta los scripts SQL del esquema y de los datos de ejemplo. */
  private async applyScripts(): Promise<void> {
    const [schema, seed] = await Promise.all([
      fetch('assets/db/schema.sql').then((r) => r.text()),
      fetch('assets/db/seed.sql').then((r) => r.text()),
    ]);
    this.db.run(schema);
    this.db.run(seed);
  }

  /** Exporta la base (blob) y la guarda en IndexedDB. */
  private async persist(): Promise<void> {
    await this.writeToIndexedDB(this.db.export());
  }

  // --------------------------------------------------------------------
  // IndexedDB: guarda/lee/borra el archivo binario de la base de datos.
  // --------------------------------------------------------------------
  private idbOpen(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.DB_KEY, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('kv')) {
          req.result.createObjectStore('kv');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private idb(): Promise<IDBDatabase> {
    this.idbConnection ??= this.idbOpen();
    return this.idbConnection;
  }

  private async writeToIndexedDB(data: Uint8Array): Promise<void> {
    const db = await this.idb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(data, 'database');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  private async readFromIndexedDB(): Promise<Uint8Array | null> {
    const db = await this.idb();
    return new Promise((resolve, reject) => {
      const req = db.transaction('kv', 'readonly').objectStore('kv').get('database');
      req.onsuccess = () =>
        resolve(req.result ? new Uint8Array(req.result as ArrayBuffer) : null);
      req.onerror = () => reject(req.error);
    });
  }

  private async deleteFromIndexedDB(): Promise<void> {
    const db = await this.idb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').delete('database');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}
