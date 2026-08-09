# Gestión de Notas (Alumnos y 3 Pruebas)

Sistema **CRUD** desarrollado en **Angular 22** con una base de datos **SQLite real**
que se ejecuta dentro del navegador (motor WebAssembly). No requiere backend, ni
servidor de base de datos, ni instalación de PostgreSQL.

## 1. Problema que resuelve

> El docente necesita registrar las notas de las **3 pruebas** de cada alumno y
> obtener **automáticamente** el promedio (suma entre 3) y la condición
> (Aprobado/Desaprobado), con un historial consultable y editable.

El sistema automatiza ese proceso: se ingresa solo las notas de cada prueba y la
base de datos calcula promedio y condición mediante **triggers de SQL**.

## 2. Tecnologías

| Componente | Tecnología |
|---|---|
| Frontend | Angular 22 (standalone, Signals, Reactive Forms) |
| Estilos | Tailwind CSS v4 (via PostCSS, sin CDN) |
| Base de datos | SQLite vía `sql.js` (WebAssembly), ejecutada en el navegador |
| Persistencia | IndexedDB (los datos sobreviven al recargar la página) |
| Build | Angular CLI (esbuild) |

### ¿Cómo funciona la base de datos sin un servidor?

1. Al iniciar, la app carga el motor **SQLite compilado a WebAssembly** desde
   `src/assets/db/sql-wasm.wasm`.
2. Si es la primera vez, ejecuta los scripts `schema.sql` (estructura) y
   `seed.sql` (datos de ejemplo).
3. Después de cada operación, la base se exporta y se guarda en **IndexedDB**.
   Al recargar, se recupera la copia guardada en lugar de volver a crear todo.

## 3. Base de datos (modelo relacional)

Dos tablas con una relación **1:N** entre Alumno y Nota:

```
erDiagram
    ALUMNO ||--o{ NOTA : "tiene"
```

| Tabla | Descripción | Claves foráneas |
|---|---|---|
| `alumno` | Estudiantes | — |
| `nota` | Las 3 pruebas de cada alumno | `alumno_id → alumno` |

> El modelo detallado con atributos, cardinalidades y reglas de negocio está en
> **[docs/modelo-ER.md](docs/modelo-ER.md)**.

### Reglas de negocio implementadas en SQL

- **Promedio simple**, calculado por un **trigger**:
  `Promedio = (prueba1 + prueba2 + prueba3) / 3`.
- **Condición automática**: `Aprobado` si promedio ≥ 10.5, si no `Desaprobado`.
- **Sin notas duplicadas**: `UNIQUE (alumno_id)` en `nota`.
- **Integridad referencial**: `CASCADE` elimina las notas al borrar un alumno.
- Notas validadas entre **0 y 20** (`CHECK` y validación en el formulario).

## 4. Funcionalidades (procesos automatizados)

- **CRUD completo** de Alumnos y Notas (Crear, Leer, Actualizar, Eliminar).
- **Cálculo automático** de promedio y condición al registrar/editar una nota.
- **Dashboard** de notas: total, promedio general y aprobados/desaprobados.
- **Búsqueda**: filtros por alumno, apellidos o código.
- **Persistencia automática** en IndexedDB después de cada cambio.
- **Vaciar datos**: borra todos los registros de la base y deja las tablas vacías.

## 5. Requisitos previos

- [Node.js](https://nodejs.org/) v20 o superior (se usó v24) y npm.

## 6. Instalación y ejecución

```bash
# 1) Instalar dependencias
npm install

# 2) Levantar el servidor de desarrollo
npm start            # o: ng serve --open
```

Abrir la aplicación en `http://localhost:4200`.

```bash
# Compilar para producción (opcional)
npm run build        # genera la carpeta dist/
```

> No se necesita ninguna base de datos externa: el motor SQLite se descarga como
> asset de la propia aplicación.

## 7. Estructura del proyecto

```
gestion-cursos/
├── README.md                        # Este documento
├── docs/
│   └── modelo-ER.md                 # Modelo entidad-relación y reglas de negocio
├── src/
│   ├── assets/db/
│   │   ├── schema.sql               # Definición de tablas, FKs y triggers
│   │   ├── seed.sql                 # Datos de ejemplo
│   │   └── sql-wasm.wasm            # Motor SQLite compilado a WebAssembly
│   └── app/
│       ├── main.ts                  # Punto de entrada de la aplicación
│       ├── core/
│       │   └── database.service.ts  # Motor SQL: init, query, execute, persistir
│       ├── shared/
│       │   └── data.service.ts      # Modelos (interfaces) + todas las consultas SQL
│       └── features/
│           ├── gestion.ts           # Lógica de la página única (2 pestañas, CRUD)
│           └── gestion.html         # Vista de la página única (Tailwind)
```

### Capas de la aplicación

1. **`DatabaseService`** — capa de infraestructura: inicializa sql.js, ejecuta
   sentencias y guarda la base en IndexedDB.
2. **`DataService`** — capa de acceso a datos: contiene los modelos y todas las
   consultas SQL agrupadas por tabla (un método por operación CRUD).
3. **`Gestion`** — capa de presentación: una sola página con pestañas para cada
   entidad, formularios validados y tablas.

## 8. Guía rápida de uso

1. **Notas**: seleccione un alumno, escriba las notas de las 3 pruebas y presione
   Guardar. El promedio y la condición se calculan solos. Use el buscador para filtrar.
2. **Alumnos**: permite administrar los datos de los estudiantes; el combo del
   formulario de Notas se llena desde esta tabla.
3. El botón **Vaciar datos** borra todos los registros de la base de datos.

## 9. Notas para la sustentación

- No es una simulación: es **SQLite real** (mismo motor que una app nativa),
  con claves foráneas, triggers y consultas SQL escritas manualmente.
- La relación Alumno→Nota se resuelve con claves foráneas y `UNIQUE`.
- Los triggers muestran cómo automatizar reglas de negocio a nivel de base de datos.
