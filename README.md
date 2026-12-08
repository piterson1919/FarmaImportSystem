# FarmaImport

Sistema de facturación en desarrollo. Esta guía explica cómo se relacionan la pantalla que ves en el navegador (frontend) y el código que recibe datos, aplica reglas y consulta la base de datos (backend).

## 1. La idea principal: dónde están el frontend y el backend

El proyecto usa **Next.js**, así que frontend y backend viven en la misma aplicación, pero no hacen el mismo trabajo:

```text
Navegador
  └─ muestra páginas, formularios, botones y estilos
       │ envía un formulario
       ▼
Servidor Next.js
  └─ valida los datos, comprueba la sesión y los permisos
       │ consulta o modifica información
       ▼
Supabase Auth + PostgreSQL
  ├─ Auth: cuentas, contraseñas y sesión
  ├─ PostgreSQL: perfiles, configuración, productos, clientes y ventas
  └─ Storage: imágenes de productos
```

No todas las páginas se ejecutan en el navegador. Las páginas del App Router son **Server Components** por defecto: Next.js las prepara en el servidor y envía el resultado al navegador. Esto permite cargar información desde la base de datos y comprobar permisos sin exponer esas operaciones al usuario.

Los formularios públicos usan **Server Actions**; los formularios del dashboard envían solicitudes a **Route Handlers** para que cada operación tenga un código HTTP propio. En ambos casos, los datos se procesan en el servidor Next.js, sin necesitar un servidor Express separado.

## 2. Cómo recorrer las capas del código

Dentro de `src`, sigue este recorrido para entender una funcionalidad:

1. **`app/` — rutas y páginas.** Cada carpeta representa parte de una dirección web. Aquí se decide qué pantalla se muestra y qué datos necesita.
2. **`components/` — interfaz reutilizable.** Formularios, botones, campos, navegación y elementos visuales. Tailwind CSS define su apariencia.
3. **`modules/` — lógica del servidor agrupada por funcionalidad.**
   - `actions.ts`: recibe los formularios públicos de autenticación mediante Server Actions.
   - `validation.ts`: reglas que deben cumplir los datos antes de guardar.
   - `repository.ts`: consultas y cambios concretos en PostgreSQL a través de Prisma.
   - `*.test.ts`: pruebas de las validaciones.
4. **`app/api/` — operaciones HTTP del dashboard.** Los Route Handlers autorizan la solicitud, validan, ejecutan cambios y devuelven el código de estado apropiado.
5. **`lib/` — conexiones y reglas compartidas.** Cliente de Supabase, cliente de Prisma y comprobaciones de sesión/rol.
6. **`database/` y `prisma/` — estructura de datos.** El SQL instala tablas, permisos y trigger en Supabase; el esquema Prisma permite consultar esas tablas desde TypeScript.

Así, una pantalla no debería encargarse por sí sola de toda la operación. La página presenta los datos, la Server Action o el Route Handler decide si se puede procesar la solicitud, la validación rechaza entradas incorrectas y el repositorio realiza el acceso a la base de datos.

## 3. Flujo completo de registro

Al abrir `/registro`, Next.js renderiza la página y usa el componente de formulario para mostrar nombre, cédula, correo y contraseña. Al pulsar **Registrarme como vendedor**:

1. El formulario envía los campos a `registerAction` en el servidor.
2. La acción pasa los valores por `registrationSchema`. Zod comprueba formato, longitud y campos obligatorios; los datos del navegador no se consideran confiables.
3. Supabase Auth crea la cuenta y guarda el nombre y la cédula como metadatos iniciales.
4. El trigger SQL `on_auth_user_created` crea automáticamente la fila relacionada en `perfiles`, activa y con rol de vendedor.
5. El servidor redirige al login. No se permite escoger el rol al registrarse: si cualquiera pudiera elegirse administrador, podría obtener acceso administrativo.

Para configurar una primera cuenta administradora, sigue el paso indicado en la sección **Preparar Supabase**. Después, los administradores podrán asignar los roles desde la aplicación.

## 4. Flujo de inicio de sesión y protección

1. `/login` muestra el formulario.
2. `loginAction` valida el correo y la contraseña en el servidor.
3. Supabase Auth comprueba las credenciales y mantiene la sesión en cookies.
4. El servidor busca el perfil asociado al identificador de Supabase. Si no está activo, cierra la sesión y no permite entrar.
5. Al solicitar una página `/dashboard/...`, el layout protegido llama a `requireUser`. Esta comprobación se ejecuta en el servidor, no depende de ocultar enlaces.
6. Las páginas de administración llaman además a `requireAdministrator`. Un vendedor que intente escribir la dirección de administración manualmente también será rechazado.

La barra de navegación cambia según el rol para que cada persona vea las opciones que puede usar; eso mejora la experiencia, pero **no reemplaza** las comprobaciones anteriores en el servidor.

## 5. Qué ocurre al guardar cada tipo de información

### Perfil personal

En `/dashboard/perfil`, el usuario puede cambiar nombre y cédula. El Route Handler vuelve a validar los datos, obtiene el perfil de la sesión en el servidor y actualiza únicamente esos campos. Correo y rol se muestran como solo lectura; el usuario no puede asignarse un rol desde este formulario.

### Usuarios

En `/dashboard/usuarios`, solo un administrador puede listar cuentas y enviar cambios de rol o estado. El Route Handler vuelve a verificar el rol, comprueba el identificador y valida los valores permitidos antes de pedir la actualización a Prisma. Un administrador no puede desactivar su propia cuenta desde esta pantalla. Las operaciones del dashboard responden con códigos HTTP: `200` al actualizar, `201` al crear la configuración inicial, `4xx` para solicitudes o permisos no válidos y `500` ante un fallo inesperado.

### Datos fiscales

En `/dashboard/configuracion`, el Route Handler exige administrador y valida razón social, RIF, dirección, teléfono e IVA. El repositorio guarda una única fila de configuración: la crea la primera vez y la actualiza en las siguientes.

### Productos e inventario

En `/dashboard/productos`, solo los administradores acceden al catálogo y a sus operaciones. La lista busca por nombre, categoría o SKU y pagina los resultados. El formulario permite crear una categoría y seleccionarla sin salir del producto. El detalle advierte cuando hay 5 unidades o menos. Las imágenes se guardan en el bucket público `imagenes` de Supabase Storage, con escritura reservada a administradores. Si PostgreSQL rechaza el borrado porque el producto ya tiene ventas, se puede desactivar en su lugar.

### Punto de venta, clientes e historial

En `/dashboard/pos`, el vendedor busca productos activos con stock, asigna un cliente registrado, elige el método de pago y revisa subtotal, IVA y total. El precio, el stock, los números de factura/control y el vendedor se vuelven a determinar en `registrar_venta`, una función SQL transaccional; no se confía en los totales enviados por el navegador. Si una validación de stock falla, la operación completa se revierte.

En `/dashboard/clientes`, los usuarios autenticados consultan, buscan, ordenan, crean y editan clientes. El borrado pide confirmación y PostgreSQL lo impide si el cliente ya tiene ventas relacionadas.

En `/dashboard/ventas`, el servidor filtra cada consulta al vendedor autenticado; un administrador puede consultar todas las ventas y filtrar por vendedor. La política RLS de PostgreSQL aplica la misma restricción. Las ventas finalizadas no se editan ni eliminan físicamente: pueden anularse mediante `anular_venta`, que comprueba permisos, registra el motivo y devuelve las unidades al inventario. `/dashboard/ventas/[saleId]` permite consultar el detalle y solo muestra registros autorizados.

## 6. Sesiones, base de datos y permisos

- **Supabase Auth** administra credenciales y sesión. La clave secreta de Supabase no debe ponerse en el código ni enviarse al navegador.
- **Prisma** conecta el backend con PostgreSQL y asigna nombres de TypeScript a las tablas/columnas de la base de datos.
- **El trigger SQL** enlaza cada nuevo usuario de Supabase Auth con su perfil.
- **Row Level Security (RLS)** agrega permisos en PostgreSQL para los accesos autenticados permitidos por las políticas.
- **Zod** valida los valores que llegan desde formularios; los atributos `required`, `min` o `max` del HTML ayudan al usuario, pero no sustituyen esa validación.
- **Vitest** comprueba, por ejemplo, que correos, cédulas y porcentajes inválidos sean rechazados.

## 7. Preparar Supabase y ejecutar

Para ejecutar la aplicación en Docker solo necesitas Docker Engine y Docker Compose. Para que funcionen el registro, el inicio de sesión, la base de datos y las imágenes, también necesitas un proyecto Supabase propio; Docker no crea ni incluye ese servicio.

1. Copia `.env.example` a un archivo `.env` en la raíz. En PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

2. En `.env`, completa los datos de tu proyecto:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_publica_anon
   DATABASE_URL=postgresql://...tu_url_de_conexion_pool...
   DIRECT_URL=postgresql://...tu_url_de_conexion_directa...
   ```

   Los valores se obtienen del panel de Supabase. No publiques `.env` ni subas claves privadas al repositorio.

3. En Supabase, abre **SQL Editor** y ejecuta `database/001_module.sql`, `database/002_module2.sql`, `database/003_products_admin_only.sql` y `database/004_module3_sales_customers.sql`, en ese orden. Productos está reservado a administradores; la migración del módulo 3 instala las tablas, RLS y funciones transaccionales para clientes y ventas.
4. Desde una terminal en la carpeta del proyecto, construye y ejecuta la aplicación:

   ```powershell
   docker compose up --build
   ```

   Abre `http://localhost:3000/login` para iniciar sesión o `http://localhost:3000/registro` para crear el primer usuario. Para detener el contenedor, pulsa `Ctrl+C`; para eliminarlo, ejecuta `docker compose down`.

   También puedes iniciar el contenedor sin configurar `.env` para comprobar que la aplicación arranca, pero las funciones que dependen de Supabase no estarán disponibles. Si cambias `NEXT_PUBLIC_SUPABASE_URL`, vuelve a construir con `docker compose up --build` para actualizar la configuración de imágenes permitidas.

5. Si necesitas que esa primera cuenta administre el sistema, después de registrarla cambia su rol una sola vez desde el SQL Editor:

   ```sql
   UPDATE public.perfiles
   SET rol = 'administrator'
   WHERE email = 'tu-correo@ejemplo.com';
   ```

   Luego inicia sesión con esa cuenta.

Para desarrollo local sin Docker, instala Node.js y ejecuta `npm install` y `npm run dev`.

## 8. Comandos útiles

```powershell
npm run dev       # iniciar la aplicación para desarrollo
npm run build     # comprobar y crear la compilación de producción
npm start         # servir la compilación ya creada
npm test          # ejecutar pruebas unitarias
npm run test:watch
npm run lint      # revisar el código con ESLint
npx tsc --noEmit  # comprobar tipos de TypeScript
```

## 9. Pantallas disponibles y alcance actual

| Dirección | Acceso | Para qué sirve |
|---|---|---|
| `/login` | Público | Iniciar sesión |
| `/registro` | Público | Crear cuenta de vendedor |
| `/dashboard` | Usuario activo | Inicio |
| `/dashboard/pos` | Usuario activo | Registrar ventas y descontar stock |
| `/dashboard/ventas` | Usuario activo (vendedor: propias; administrador: todas) | Filtrar y consultar ventas |
| `/dashboard/ventas/[saleId]` | Usuario activo (venta propia o administrador) | Consultar una venta y anularla |
| `/dashboard/clientes` | Usuario activo | Gestionar clientes |
| `/dashboard/productos` | Usuario activo (edición: administrador) | Buscar productos, consultar inventario y gestionar el catálogo |
| `/dashboard/perfil` | Usuario activo | Editar nombre y cédula |
| `/dashboard/usuarios` | Administrador | Consultar usuarios y cambiar rol/estado |
| `/dashboard/configuracion` | Administrador | Editar datos fiscales e IVA |

Los módulos implementados cubren usuarios, perfiles, configuración fiscal, productos, categorías, clientes y ventas.
