-- =====================================================================
--  Sistema: Gestión de Cursos y Notas
--  Archivo: seed.sql
--  Descripción: Datos de ejemplo para poblar la base de datos.
--  Nota: los triggers de NOTA calculan promedio y condicion automáticamente.
-- =====================================================================

-- Alumnos ---------------------------------------------------------------
INSERT INTO alumno (codigo, nombres, apellidos, email) VALUES
  ('1', 'Ana María',      'Gutiérrez Paredes', 'ana.gutierrez@uni.edu.pe'),
  ('2', 'Carlos Andrés',  'Ramírez Soto',      'carlos.ramirez@uni.edu.pe'),
  ('3', 'Lucía Fernanda', 'Torres Vega',       'lucia.torres@uni.edu.pe'),
  ('4', 'Jorge Luis',     'Mendoza Flores',    'jorge.mendoza@uni.edu.pe'),
  ('5', 'Valeria Roxana', 'Castro Díaz',       'valeria.castro@uni.edu.pe'),
  ('6', 'Diego Fernando', 'Salazar Rojas',     'diego.salazar@uni.edu.pe'),
  ('7', 'Camila Alejandra','Núñez Herrera',    'camila.nunez@uni.edu.pe'),
  ('8', 'Renato Sebastián','Huamán Quispe',    'renato.huaman@uni.edu.pe');

-- Notas: cada alumno tiene sus 3 pruebas (el trigger llena promedio y condicion)
INSERT INTO nota (alumno_id, prueba1, prueba2, prueba3) VALUES
  (1, 16, 17, 18),
  (2, 12, 13, 14),
  (3, 14, 15, 13),
  (4, 08, 09, 10),
  (5, 19, 20, 20),
  (6, 11, 12, 10),
  (7, 15, 14, 16),
  (8, 09, 08, 10);
