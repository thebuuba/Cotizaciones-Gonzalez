# Cotizaciones González

PWA privada para una sola persona. Guarda primero en IndexedDB, sincroniza inmediatamente con Supabase cuando hay internet y conserva una cola local cuando no hay conexión.

## Desarrollo local

```bash
npm install
copy .env.example .env.local
npm run dev
```

Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. La aplicación bloquea el acceso si Supabase no está configurado. Nunca uses una clave `service_role` o `sb_secret_` en la PWA.

## Supabase

```bash
supabase login
supabase link --project-ref yyfrfptxzaokmfcsfoxf
supabase migration list --linked
supabase db push --linked --dry-run
supabase db push --linked
```

RLS limita las filas al propietario y `business-assets` es privado. La sincronización ocurre al iniciar, guardar, recuperar internet, volver a la app, cada 60 segundos mientras está visible y desde el botón manual.

## Pruebas E2E privadas

Copia `.env.e2e.example` a `.env.e2e.local` y completa las credenciales del único propietario. Este archivo está ignorado por Git.

```bash
npm run test:e2e
```

## Keep-alive de Supabase

El workflow `Supabase keep-alive` mantiene activa la base de datos PostgreSQL desde GitHub Actions:

1. **Consulta programada cada 6 horas (`database-check`):**
   - Ejecuta `node scripts/supabase-keep-alive.mjs` a las 00:17, 06:17, 12:17 y 18:17 UTC (y también se puede lanzar manualmente con `workflow_dispatch` o localmente con `npm run keep-alive`).
   - Usa la variable de repositorio `SUPABASE_URL` y el secreto `SUPABASE_PUBLISHABLE_KEY` con `permissions: {}`.
2. **Protección contra desactivación automática a los 60 días (`keep-schedule-active`):**
   - [GitHub desactiva los workflows programados de repositorios públicos tras 60 días sin commits en la rama por defecto](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).
   - Los días 1 y 15 de cada mes a las 03:23 UTC, este job aislado (sin acceso a secretos de Supabase) revisa la antigüedad del último commit en `main`; solo si pasaron **45 días o más**, crea un commit vacío (`[skip ci]`) para reiniciar el contador de 60 días sin tocar archivos del proyecto.

### Consulta en PostgreSQL y seguridad

- La migración `add_keep_alive` crea la tabla dedicada `public.keep_alive` con una única fila (`id = 1`), RLS habilitado y permiso exclusivo `SELECT` para `anon` y `authenticated` (sin permisos de escritura).
- `scripts/supabase-keep-alive.mjs` consulta primero `public.keep_alive` (lectura real de índice + fila en PostgreSQL, con `Cache-Control: no-cache, no-store` y reintentos ante fallos transitorios).
- Si la migración `add_keep_alive` aún no se ha aplicado en el proyecto remoto, hace fallback automático a `export_diagnostics` verificando estrictamente que RLS devuelva `[]` y falla si aparece cualquier fila privada.

Aplica la migración en Supabase cuando quieras activar la tabla dedicada:

```bash
supabase login
supabase link --project-ref yyfrfptxzaokmfcsfoxf
supabase db push --linked --dry-run
supabase db push --linked
```

Esto reduce al mínimo el riesgo de pausa por inactividad en el plan Free; para garantía contractual sin pausas, [Supabase recomienda un plan de pago](https://supabase.com/docs/guides/platform/free-project-pausing).

## Verificación esencial

```bash
npm run lint
npm run typecheck
npm test -- --run --exclude .worktrees/**
npm run build
```
