# Modelo Entidad-Relación — Gestión de Notas (Alumnos y 3 Pruebas)

## 1. Diagrama (Mermaid)

```mermaid
erDiagram
    ALUMNO {
        int    id PK
        text   codigo UK
        text   nombres
        text   apellidos
        text   email UK
    }
    NOTA {
        int    id PK
        int    alumno_id FK
        real   prueba1
        real   prueba2
        real   prueba3
        real   promedio
        text   condicion
    }

    ALUMNO ||--o{ NOTA : "tiene"
```

## 2. Descripción de las entidades

### ALUMNO
Estudiante registrado en el sistema.

| Atributo | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK, AUTOINCREMENT | Identificador único |
| `codigo` | TEXT | UNIQUE, NOT NULL | Código corto (ej. `1`, `2`, `3`...) |
| `nombres` | TEXT | NOT NULL | Nombre(s) |
| `apellidos` | TEXT | NOT NULL | Apellido(s) |
| `email` | TEXT | UNIQUE, NOT NULL | Correo institucional |

### NOTA
Las **3 pruebas** de un alumno. Cada alumno tiene una única fila de notas, por lo
que `alumno_id` es **UNIQUE** (un alumno no puede tener dos registros de notas).

| Atributo | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK, AUTOINCREMENT | Identificador único |
| `alumno_id` | INTEGER | FK → ALUMNO, UNIQUE, NOT NULL | Alumno evaluado |
| `prueba1` | REAL | NOT NULL, CHECK (0..20) | Nota de la prueba 1 |
| `prueba2` | REAL | NOT NULL, CHECK (0..20) | Nota de la prueba 2 |
| `prueba3` | REAL | NOT NULL, CHECK (0..20) | Nota de la prueba 3 |
| `promedio` | REAL | Calculado por trigger | Promedio simple de las 3 pruebas |
| `condicion` | TEXT | Calculado por trigger | `Aprobado` / `Desaprobado` |

## 3. Cardinalidades

| Relación | Cardinalidad | Lectura |
|---|---|---|
| ALUMNO → NOTA | **1 : 1** | Un alumno tiene una fila de notas; una nota pertenece a un solo alumno. |

Relación **1:N** en la base (con `UNIQUE` en `alumno_id` se limita a una fila por
alumno, evitando duplicados).

## 4. Reglas de negocio automatizadas (triggers SQL)

Fórmula del promedio (promedio simple de las 3 pruebas):

```
Promedio = (prueba1 + prueba2 + prueba3) / 3
```

Condición:

```
Condición = 'Aprobado'     si Promedio >= 10.5
          = 'Desaprobado'  si Promedio <  10.5
```

Estas reglas están implementadas como **triggers** en `schema.sql`
(`trg_nota_promedio_insert` y `trg_nota_promedio_update`), por lo que el
cálculo ocurre a nivel de base de datos: la aplicación solo ingresa las notas
de cada prueba y nunca "adivina" el resultado.

### Otras reglas

- **UNIQUE (alumno_id)**: evita registrar dos veces las notas de un mismo alumno.
- **CHECK (notas BETWEEN 0 AND 20)**: las notas deben estar en la escala 0–20.
- **ON DELETE CASCADE** en `nota.alumno_id`: al borrar un alumno se eliminan sus
  notas, evitando datos huérfanos.

## 5. Procesos que se automatizan

1. **Registro de notas**: al guardar una nota, el trigger calcula promedio y
   condición al instante.
2. **Edición de notas**: al actualizar cualquier prueba, el trigger recalcula
   automáticamente promedio y condición.
3. **Resumen (dashboard)**: consulta agregada SQL (`COUNT`, `AVG`, `SUM` con
   `CASE`) que muestra total de notas, promedio general y aprobados/desaprobados.
4. **Búsqueda**: consultas `LIKE` sobre nombre/código del alumno en la tabla de notas.
5. **Persistencia**: la base se exporta a IndexedDB después de cada operación,
   manteniendo los datos entre sesiones.
6. **Integridad referencial**: las claves foráneas garantizan que no existan
   registros huérfanos.

## 6. Scripts SQL

- **[schema.sql](../src/assets/db/schema.sql)**: `CREATE TABLE`, claves foráneas,
  restricciones y triggers.
- **[seed.sql](../src/assets/db/seed.sql)**: datos de ejemplo (8 alumnos y 8
  filas de notas, una por alumno).
