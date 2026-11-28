# INVICTOS

App del grupo de jóvenes Invictos: asistencia, seguimiento, notas y alertas de cada sede.
Web app instalable (PWA): se usa desde el navegador o se agrega a la pantalla de inicio del celular y recibe notificaciones, sin pasar por las tiendas de apps.

**Stack:** Next.js 16 (App Router, Server Actions) · Tailwind CSS 4 · Drizzle ORM · Supabase (Postgres, Auth, Storage) · Web Push (VAPID).

## Puesta en marcha

1. **Crear el proyecto en Supabase**
   - *Authentication → Providers → Email*: dejar activado. Recomendado: desactivar **Confirm email**, porque las cuentas solo se crean desde invitaciones.
   - *Authentication → URL Configuration*: poner la URL de la app en **Site URL** y agregar `https://tu-app/auth/confirm` en **Redirect URLs**.
   - *Authentication → Emails → Reset Password*: cambiar el link del template por
     ```html
     <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/nueva-contrasena">Elegir contraseña nueva</a>
     ```
     Así el link funciona aunque se abra en otro dispositivo o fuera de la app instalada. Sin este cambio también funciona, pero solo si se abre en el mismo navegador donde se pidió.

2. **Variables de entorno**
   ```bash
   cp .env.example .env.local
   npm run vapid            # copiar las claves a NEXT_PUBLIC_VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY
   ```
   Completar el resto con los datos de Supabase (*Project Settings → API* y *Database → Connection string*, usando el **Transaction pooler**).

3. **Base de datos**
   ```bash
   npm install
   npm run db:migrate       # crea las tablas (drizzle/0000_init.sql)
   ```
   Después ejecutar `supabase/setup.sql` en *SQL Editor* para crear el bucket privado de fotos.

4. **Primera sede y su administrador**
   ```bash
   npm run bootstrap -- "Transradio" juan@ejemplo.com "Juan Pérez" "una-contraseña-segura"
   ```
   Si el email ya existe (por ejemplo, alguien que administra otra sede) se reutiliza esa cuenta.
   Desde la app, el administrador invita al resto de los servidores en **Servidores → Invitar servidor**: se genera un link que se puede mandar por WhatsApp.

5. **Desarrollo**
   ```bash
   npm run dev
   ```

## Deploy (Vercel)

- Importar el repo y cargar las mismas variables de entorno. `NEXT_PUBLIC_APP_URL` tiene que ser la URL pública.
- `vercel.json` programa `/api/cron/daily` todos los días a las 8:00 (Argentina). Vercel manda `Authorization: Bearer $CRON_SECRET` automáticamente si la variable `CRON_SECRET` está cargada.
- Para usar otro scheduler: `curl -H "Authorization: Bearer $CRON_SECRET" https://tu-app/api/cron/daily`.

## Cómo está armado

```
src/
  app/
    login/                      Inicio de sesión
    recuperar/  nueva-contrasena/  auth/confirm/   Recuperar contraseña
    invitacion/[token]/         Aceptar invitación / crear cuenta
    instalar/                   Guía para instalar + activar avisos
    sedes/                      Elegir o cambiar de sede
    s/[siteId]/                 Todo lo de una sede (layout con navegación)
      asistencia/  jovenes/  alertas/  servidores/  ajustes/ (encuentros, notificaciones)
    api/cron/daily/             Tarea diaria (cumpleaños y ausencias)
    manifest.ts                 Manifest de la PWA
  server/
    db/schema.ts                Esquema Drizzle
    auth.ts                     requireUser / requireMembership (autorización por sede y rol)
    queries.ts                  Lecturas
    actions/                    Server Actions (escrituras)
    jobs.ts                     Lógica de la tarea diaria
    push.ts                     Envío de notificaciones
    photos.ts                   Fotos en Supabase Storage (bucket privado, URLs firmadas)
  components/                   UI compartida
public/sw.js                    Service worker: notificaciones y página sin conexión
```

### Seguridad y varias sedes

- Un usuario pertenece a varias sedes a través de `memberships`, con un rol por sede: `admin`, `leader` o `server`.
- **Toda** lectura y escritura de una sede pasa por `requireMembership(siteId, rolMínimo)`, que verifica la pertenencia en el servidor. Las consultas siempre filtran por `site.id`.
- Drizzle se conecta como dueño de la base, así que no depende de RLS. Igual, todas las tablas tienen RLS activado **sin políticas**: con las claves públicas de Supabase no se puede leer nada por la API REST.
- Teléfono y dirección los ve todo el equipo de la sede. Líder y Servidor pueden lo mismo; el Líder además asigna alertas.
- Cualquiera puede ponerse alertas a sí mismo; Líderes y Administradores también se las asignan a otros.
- Eventos (evangelismo, juntada, otro): se crean desde Asistencia, se les toma asistencia igual que a un encuentro y no cuentan para las alertas de ausencia.
- Un joven se puede dar de baja (sale de las listas, conserva su historial) y reactivar.
- Las notas privadas (`is_private`) solo se devuelven a quien las escribió.

### Notificaciones

- En iPhone funcionan con iOS 16.4 o más nuevo y **solo si la app está agregada a la pantalla de inicio**. El permiso se pide con un toque, en `/instalar` o en *Ajustes → Notificaciones*.
- Cada dispositivo guarda su suscripción en `push_subscriptions`; las que vencen se borran solas.
- La tarea diaria:
  - crea alertas de cumpleaños (7 días antes) y avisa a cada servidor según la anticipación que eligió;
  - crea una alerta cuando alguien falta 3 encuentros seguidos y se la asigna a quien lo acompaña (o a un líder);
  - los días de encuentro, a la mañana, recuerda que hay encuentro y que hay que tomar asistencia.
- Cada servidor elige qué avisos recibir y de qué sedes en *Ajustes → Notificaciones*.

### Encuentros y acompañantes

- El administrador carga los días y el horario en *Ajustes → Días y horario de encuentros*. Inicio muestra si hoy hay encuentro o cuál es el próximo.
- Líderes y administradores eligen quién acompaña a cada joven desde su perfil. Las alertas abiertas de ese joven pasan a la persona nueva y le llega un aviso. En *Jóvenes → Los que acompaño* cada servidor ve a los suyos.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run typecheck` / `npm run lint` | Chequeos |
| `npm run db:generate` | Genera una migración después de cambiar el esquema |
| `npm run db:migrate` | Aplica las migraciones |
| `npm run db:studio` | Explorador de la base |
| `npm run bootstrap` | Crea una sede y su administrador |
| `npm run vapid` | Genera claves VAPID para las notificaciones |
# invictos-sede
