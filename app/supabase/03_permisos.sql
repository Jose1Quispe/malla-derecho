-- Da acceso a la API (Data API) a las tablas. Las reglas RLS siguen limitando qué filas ve cada uno.
grant usage on schema public to anon, authenticated;
grant select on materias, prerequisitos to anon, authenticated;
grant select, insert, update, delete on perfiles, aprobadas to authenticated;
