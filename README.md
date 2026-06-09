# SIGEI

**Sistema Integral de Gestión de Equipos e Inventario**

SIGEI es una plataforma web full-stack para administrar el ciclo de vida de equipos de TI: inventario, tickets de soporte, mantenimiento preventivo, reportes, auditoría y control de acceso basado en roles (RBAC).

Desarrollado por [DeluxeImport](https://github.com/DeluxeImport).

---

## Tabla de contenidos

- [Características](#características)
- [Stack tecnológico](#stack-tecnológico)
- [Requisitos](#requisitos)
- [Inicio rápido](#inicio-rápido)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Documentación](#documentación)
- [Roles y permisos](#roles-y-permisos)
- [Servicios auxiliares](#servicios-auxiliares)
- [Licencia](#licencia)

---

## Características

| Módulo | Descripción |
|--------|-------------|
| **Inventario** | Registro de equipos con código de inventario, QR, categorías, ubicaciones, proveedores, garantías y historial de cambios |
| **Tickets** | Gestión de incidencias, reparaciones, traslados y bajas con prioridades, SLAs y vista Kanban |
| **Mantenimiento** | Programación preventiva con generación automática de tickets (cron diario 08:00) |
| **Usuarios y roles** | RBAC con permisos granulares; bloqueo por intentos fallidos; 2FA opcional (TOTP) |
| **Reportes y KPIs** | Dashboard con métricas; exportación Excel/PDF de equipos y tickets |
| **Notificaciones** | Tiempo real vía WebSocket (Socket.IO) y registro persistente |
| **Auditoría** | Log de acciones con datos antes/después, IP y user-agent |
| **Archivos** | Almacenamiento S3-compatible (MinIO) para adjuntos de equipos y tickets |

---

## Stack tecnológico

### Backend (`api/`)

- **NestJS 10** — API REST modular
- **Prisma 5** + **PostgreSQL 16** — ORM y base de datos
- **Redis 7** + **BullMQ** — colas de trabajo
- **JWT** + **Passport** — autenticación (access + refresh tokens)
- **Socket.IO** — notificaciones en tiempo real
- **MinIO** — almacenamiento de archivos
- **Swagger** — documentación interactiva en `/api/docs`

### Frontend (`web/`)

- **React 18** + **TypeScript**
- **Vite 5** — bundler y dev server
- **Tailwind CSS** — estilos
- **TanStack Query** — estado del servidor y caché
- **Zustand** — estado de autenticación
- **React Router 6** — enrutamiento con lazy loading
- **Recharts** — gráficos en dashboard y reportes

### Infraestructura

- **Docker Compose** — entorno de desarrollo completo (Postgres, Redis, MinIO, MailHog, API, Web)
- **Nginx** — servir frontend en producción con proxy a la API

---

## Requisitos

- **Node.js** 20+
- **Docker** y **Docker Compose** (recomendado)
- **Git**

Para desarrollo local sin Docker también necesitas PostgreSQL 16, Redis 7 y MinIO instalados por separado.

---

## Inicio rápido

### 1. Clonar el repositorio

```bash
git clone https://github.com/DeluxeImport/SIGEI.git
cd SIGEI
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` y define al menos:

- `ADMIN_PASSWORD` — contraseña del administrador inicial (obligatoria para el seed)
- `JWT_SECRET` y `JWT_REFRESH_SECRET` — mínimo 32 caracteres en producción

### 3. Levantar con Docker Compose

```bash
docker compose up -d
```

Servicios disponibles:

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:5173 |
| API | http://localhost:3000/api/v1 |
| Swagger | http://localhost:3000/api/docs |
| MinIO Console | http://localhost:9001 |
| MailHog (correo dev) | http://localhost:8025 |

### 4. Migrar y sembrar la base de datos

```bash
docker compose exec api npx prisma migrate deploy
docker compose exec api npm run prisma:seed
```

### 5. Iniciar sesión

Usa las credenciales definidas en `.env`:

- **Email:** valor de `ADMIN_EMAIL` (por defecto `admin@tu-dominio.com`)
- **Contraseña:** valor de `ADMIN_PASSWORD`

---

## Desarrollo local (sin Docker para API/Web)

```bash
# Infraestructura
docker compose up -d postgres redis minio mailhog

# API
cd api
npm ci
npx prisma generate
npx prisma migrate dev
ADMIN_PASSWORD=tu_clave npm run prisma:seed
npm run start:dev

# Web (otra terminal)
cd web
npm ci
npm run dev
```

---

## Estructura del proyecto

```
SIGEI/
├── api/                    # Backend NestJS
│   ├── prisma/             # Schema, migraciones y seed
│   └── src/
│       ├── auth/           # Login, JWT, 2FA
│       ├── equipos/        # Inventario
│       ├── tickets/        # Mesa de ayuda
│       ├── mantenimiento/  # Preventivo programado
│       ├── reportes/       # Exportaciones Excel/PDF
│       ├── kpis/           # Métricas del dashboard
│       ├── notificaciones/ # WebSocket + persistencia
│       ├── auditoria/      # Log de cambios
│       ├── archivos/       # Upload MinIO
│       └── common/         # Guards, filtros, interceptores
├── web/                    # Frontend React
│   └── src/
│       ├── pages/          # Páginas por módulo
│       ├── components/     # Layout, UI compartida
│       ├── store/          # Zustand (auth)
│       └── lib/            # Cliente HTTP (axios)
├── docs/                   # Documentación detallada
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Documentación

| Documento | Contenido |
|-----------|-----------|
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Diagramas, flujos y decisiones de diseño |
| [docs/API.md](docs/API.md) | Endpoints REST, autenticación y permisos |
| [docs/MODELO-DATOS.md](docs/MODELO-DATOS.md) | Entidades, relaciones y enums |
| [docs/DESARROLLO.md](docs/DESARROLLO.md) | Guía para contribuir y convenciones |
| [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) | Producción con Docker y variables críticas |

La documentación interactiva de la API está disponible en **Swagger** (`/api/docs`) cuando el servidor está en ejecución.

---

## Roles y permisos

El sistema incluye cinco roles predefinidos (sembrados en `prisma/seed.ts`):

| Rol | Alcance |
|-----|---------|
| **Administrador** | Acceso total |
| **Supervisor** | Supervisión de equipos, tickets, mantenimiento y reportes |
| **Gestor Inventario** | CRUD de equipos, catálogos e importación |
| **Técnico** | Atención de tickets asignados y cambio de estado de equipos |
| **Solicitante** | Consulta de equipos y creación de tickets |

Los permisos se verifican en cada endpoint mediante el decorador `@RequirePermissions()`. Ver la lista completa en [docs/API.md](docs/API.md).

---

## Servicios auxiliares

| Servicio | Uso en SIGEI |
|----------|--------------|
| **PostgreSQL** | Datos transaccionales |
| **Redis** | BullMQ (colas) y caché de sesiones |
| **MinIO** | Fotos de equipos y adjuntos de tickets |
| **MailHog / SMTP** | Notificaciones por correo (dev/prod) |

---

## Scripts útiles

```bash
# API
npm run start:dev          # Desarrollo con hot-reload
npm run build              # Compilar para producción
npm run test               # Tests unitarios
npm run prisma:studio      # UI de base de datos

# Web
npm run dev                # Dev server Vite
npm run build              # Build de producción
npm run lint               # ESLint
```

---

## Licencia

Proyecto privado de [DeluxeImport](https://github.com/DeluxeImport). Todos los derechos reservados.
