# FarmaImport

Base del módulo de usuarios y configuración para el sistema de facturación. La interfaz y los mensajes están en español; nombres, lógica y modelos de datos están en inglés.

## Stack y capas

- Next.js App Router, TypeScript y Tailwind CSS para presentación y endpoints/acciones del servidor.
- `src/modules/*/actions.ts` valida solicitudes y aplica los casos de uso; `repositories.ts` concentra el acceso Prisma a PostgreSQL.
- Supabase Auth administra contraseñas y sesiones JWT en cookies seguras; Prisma accede a las tablas de negocio.
- Zod valida entradas en el servidor y Vitest ejecuta pruebas unitarias.
- Docker ejecuta la aplicación; Supabase aloja Postgres y Auth.

## Preparación

1. Crea un proyecto Supabase y copia `.env.example` a `.env`.
2. Completa `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DATABASE_URL` (URL del pool) y `DIRECT_URL` (conexión directa).
3. Ejecuta `database/001_module.sql` en el SQL Editor de Supabase.
4. Instala y ejecuta localmente con `npm install`, `npm run dev`. Para el contenedor usa `docker compose up --build`.

El trigger crea automáticamente un perfil activo como vendedor. El registro público no permite escoger rol: permitir que cualquier visitante se registre como administrador daría acceso total. Después de crear la primera cuenta, promociónala una sola vez desde el SQL Editor:

```sql
UPDATE public.perfiles
SET rol = 'administrator'
WHERE email = 'correo-del-administrador@ejemplo.com';
```

Los siguientes cambios de rol y estado se hacen desde la pantalla de administración. La política de base de datos impide a los usuarios cambiar sus propios campos de rol o estado.

Rutas de este módulo: `/login`, `/registro`, `/dashboard`, `/dashboard/usuarios`, `/dashboard/configuracion` y `/dashboard/perfil`. El resto de módulos (productos, ventas e informes) se añadirán posteriormente.
