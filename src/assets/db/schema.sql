-- =====================================================================
--  Sistema: Gestión de Cursos y Notas
--  Archivo: schema.sql
--  Descripción: Define el esquema relacional simplificado.
--  Motor: SQLite (se ejecuta en el navegador vía sql.js / WebAssembly)
-- =====================================================================

-- Activa el control de las claves foráneas en la conexión.
PRAGMA foreign_keys = ON;

-- Versión del esquema: si una base guardada tiene una versión distinta,
-- la aplicación la descarta y recrea el esquema con datos de ejemplo.
PRAGMA user_version = 2;

-- ---------------------------------------------------------------------
-- ALUMNO: estudiante registrado en el sistema.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alumno (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo    TEXT    NOT NULL UNIQUE,
  nombres   TEXT    NOT NULL,
  apellidos TEXT    NOT NULL,
  email     TEXT    NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- NOTA: las 3 pruebas de cada alumno.
-- Relación: un alumno tiene UNA fila de notas (UNIQUE alumno_id).
-- promedio y condicion los calculan los triggers automáticamente.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nota (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id INTEGER NOT NULL UNIQUE,
  prueba1   REAL    NOT NULL DEFAULT 0 CHECK (prueba1 BETWEEN 0 AND 20),
  prueba2   REAL    NOT NULL DEFAULT 0 CHECK (prueba2 BETWEEN 0 AND 20),
  prueba3   REAL    NOT NULL DEFAULT 0 CHECK (prueba3 BETWEEN 0 AND 20),
  promedio  REAL    NOT NULL DEFAULT 0,
  condicion TEXT    NOT NULL DEFAULT 'Desaprobado',
  FOREIGN KEY (alumno_id) REFERENCES alumno (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- TRIGGERS: calculan el promedio simple y la condición cada vez que se
-- inserta o actualiza una nota.
--   Promedio  = (prueba1 + prueba2 + prueba3) / 3
--   Condición = 'Aprobado' si Promedio >= 10.5, si no 'Desaprobado'
-- ---------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS trg_nota_promedio_insert
AFTER INSERT ON nota
BEGIN
  UPDATE nota
  SET promedio  = ROUND((NEW.prueba1 + NEW.prueba2 + NEW.prueba3) / 3.0, 2),
      condicion = CASE
        WHEN (NEW.prueba1 + NEW.prueba2 + NEW.prueba3) / 3.0 >= 10.5
        THEN 'Aprobado'
        ELSE 'Desaprobado'
      END
  WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_nota_promedio_update
AFTER UPDATE ON nota
BEGIN
  UPDATE nota
  SET promedio  = ROUND((NEW.prueba1 + NEW.prueba2 + NEW.prueba3) / 3.0, 2),
      condicion = CASE
        WHEN (NEW.prueba1 + NEW.prueba2 + NEW.prueba3) / 3.0 >= 10.5
        THEN 'Aprobado'
        ELSE 'Desaprobado'
      END
  WHERE id = NEW.id;
END;
