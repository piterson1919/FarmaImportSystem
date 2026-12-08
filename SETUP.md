# FarmaImport

Base de usuarios, configuración y productos para el sistema de facturación. La interfaz y los mensajes están en español; nombres, lógica y modelos de datos están en inglés.

## Stack y capas

- Next.js App Router, TypeScript y Tailwind CSS para presentación y endpoints/acciones del servidor.
- `src/app/api/` contiene Route Handlers para operaciones del dashboard; `src/modules/*/` mantiene validación, casos de uso y repositorios Prisma por dominio.
- Supabase Auth administra contraseñas y sesiones JWT en cookies seguras; Prisma accede a las tablas de negocio.
- Zod valida entradas en el servidor y Vitest ejecuta pruebas unitarias.
- Docker ejecuta la aplicación; Supabase aloja Postgres y Auth.

## Preparación y ejecución

Para correr la aplicación en contenedor se necesita Docker Engine y Docker Compose. Supabase es externo y necesario para que funcionen autenticación, datos e imágenes.

1. Crea un proyecto Supabase y copia `.env.example` a `.env` (`Copy-Item .env.example .env` en PowerShell).
2. Completa `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DATABASE_URL` (URL del pool) y `DIRECT_URL` (conexión directa).
3. Ejecuta `database/001_module.sql`, `database/002_module2.sql`, `database/003_products_admin_only.sql` y `database/004_module3_sales_customers.sql` en el SQL Editor de Supabase, en ese orden. La migración 004 crea clientes, ventas y detalles, añade secuencias de facturación y las funciones transaccionales de registrar/anular ventas.
4. Ejecuta `docker compose up --build` y abre `http://localhost:3000`. Detén el contenedor con `Ctrl+C` y elimínalo con `docker compose down`.

Sin `.env`, el contenedor puede arrancar, pero las funciones de Supabase no estarán disponibles. Para desarrollo local sin Docker, ejecuta `npm install` y `npm run dev`.

El trigger crea automáticamente un perfil activo como vendedor. El registro público no permite escoger rol: permitir que cualquier visitante se registre como administrador daría acceso total. Después de crear la primera cuenta, promociónala una sola vez desde el SQL Editor:

```sql
UPDATE public.perfiles
SET rol = 'administrator'
WHERE email = 'correo-del-administrador@ejemplo.com';
```

Los siguientes cambios de rol y estado se hacen desde la pantalla de administración. La política de base de datos impide a los usuarios cambiar sus propios campos de rol o estado.

Rutas de la aplicación: `/login`, `/registro`, `/dashboard`, `/dashboard/pos`, `/dashboard/ventas`, `/dashboard/ventas/[saleId]`, `/dashboard/clientes`, `/dashboard/productos`, `/dashboard/usuarios`, `/dashboard/configuracion` y `/dashboard/perfil`. El historial limita las ventas de vendedores a sus propias operaciones tanto en las consultas del servidor como mediante RLS.
