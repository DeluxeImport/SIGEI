# Arquitectura de SIGEI

## Visión general

SIGEI sigue una arquitectura **monorepo** con separación clara entre frontend (SPA React) y backend (API REST NestJS). La comunicación es HTTP/JSON con autenticación JWT Bearer, complementada por WebSocket para notificaciones en tiempo real.

```mermaid
flowchart TB
    subgraph Cliente
        WEB[React SPA<br/>Vite + Tailwind]
    end

    subgraph Backend
        API[NestJS API<br/>/api/v1]
        WS[Socket.IO Gateway]
    end

    subgraph Datos
        PG[(PostgreSQL)]
        REDIS[(Redis)]
        MINIO[(MinIO S3)]
    end

    subgraph Externos
        SMTP[SMTP / MailHog]
        CF[Cloudflare / Reverse Proxy]
    end

    WEB -->|REST + JWT| API
    WEB -->|WebSocket| WS
    API --> PG
    API --> REDIS
    API --> MINIO
    API --> SMTP
    CF --> WEB
    CF --> API
```

---

## Capas del backend

```
┌─────────────────────────────────────────┐
│  Controllers  — HTTP, Swagger, DTOs       │
├─────────────────────────────────────────┤
│  Guards       — JWT, Permisos, Throttle  │
├─────────────────────────────────────────┤
│  Services     — Lógica de negocio        │
├─────────────────────────────────────────┤
│  Prisma       — Acceso a PostgreSQL      │
└─────────────────────────────────────────┘
```

### Módulos NestJS

| Módulo | Responsabilidad |
|--------|-----------------|
| `AuthModule` | Login, refresh token, 2FA TOTP, cambio de contraseña |
| `UsersModule` | CRUD de usuarios, activación/desactivación |
| `RolesModule` | Roles y asignación de permisos |
| `EquiposModule` | Inventario, QR, historial, baja lógica |
| `TicketsModule` | Ciclo de vida de tickets, comentarios, Kanban |
| `MantenimientoModule` | Programación preventiva + cron diario |
| `CategoriasModule` | Árbol de categorías de equipos |
| `UbicacionesModule` | Jerarquía sede → piso → área |
| `ProveedoresModule` | Proveedores de equipos |
| `NotificacionesModule` | Persistencia + gateway WebSocket |
| `AuditoriaModule` | Registro inmutable de cambios |
| `KpisModule` | Métricas para dashboard |
| `ReportesModule` | Exportación Excel (xlsx) y PDF (pdfmake) |
| `ArchivosModule` | Upload/download vía MinIO |
| `SlasModule` | Consulta de SLAs por prioridad |

---

## Autenticación y autorización

### Flujo de login

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as AuthService
    participant DB as PostgreSQL

    C->>A: POST /auth/login { email, password }
    A->>DB: Buscar usuario + rol + permisos
    A->>A: Verificar argon2 hash
    A->>A: Generar access + refresh JWT
    A-->>C: { accessToken, refreshToken, user }
```

- **Access token:** corta duración (`JWT_ACCESS_EXPIRES`, default 15m)
- **Refresh token:** larga duración (`JWT_REFRESH_EXPIRES`, default 7d)
- El payload JWT incluye `sub`, `email`, `rol` y array `permisos`
- Tras 5 intentos fallidos la cuenta se bloquea 15 minutos

### RBAC

Cada endpoint protegido usa `@RequirePermissions('codigo.permiso')`. El `PermissionsGuard` compara los permisos del JWT con los requeridos. Los permisos se cargan desde la tabla `Permiso` vía `RolPermiso`.

---

## Frontend

### Enrutamiento y carga diferida

Todas las páginas (excepto login) se cargan con `React.lazy()` para reducir el bundle inicial. El layout incluye sidebar con navegación por módulo.

### Estado

| Capa | Tecnología | Uso |
|------|------------|-----|
| Auth | Zustand | `accessToken`, `refreshToken`, `user` |
| Server state | TanStack Query | Listados, detalle, KPIs |
| Forms | React Hook Form + Zod | Validación de formularios |

### Cliente HTTP

El módulo `lib/api.ts` configura axios con:

- Prefijo base `/api/v1`
- Interceptor de request: adjunta Bearer token
- Interceptor de response: refresh automático en 401 (single-flight)
- Limpieza de query params vacíos (evita errores de validación en enums)

---

## Tareas programadas

| Cron | Módulo | Acción |
|------|--------|--------|
| `EVERY_DAY_AT_8AM` | MantenimientoService | Verifica mantenimientos con `proximaFecha = hoy`; genera tickets automáticos si está configurado |

---

## Almacenamiento de archivos

Los adjuntos se suben a **MinIO** (compatible S3). Metadatos en tabla `Adjunto` con referencia polimórfica (`TipoAdjunto`: EQUIPO, TICKET, COMENTARIO).

---

## Seguridad

| Medida | Implementación |
|--------|----------------|
| Helmet | Headers HTTP seguros |
| CORS | Origen restringido a `FRONTEND_URL` |
| Rate limiting | Throttler global (100 req/min) + login (5 req/min) |
| Trust proxy | `app.set('trust proxy', 1)` para IP real tras Cloudflare |
| Validación | `ValidationPipe` con whitelist y forbidNonWhitelisted |
| Contraseñas | Argon2 |
| 2FA | TOTP via `otplib` + QR |

---

## Respuesta API estándar

Todas las respuestas exitosas pasan por `TransformInterceptor`:

```json
{
  "data": { ... },
  "meta": { "page": 1, "limit": 20, "total": 150 }
}
```

Los errores son capturados por `HttpExceptionFilter` con formato consistente.

---

## Entornos Docker

`docker-compose.yml` define targets `development` y los Dockerfiles incluyen stage `production`:

- **API production:** Node 20 Alpine, solo `dist/` y Prisma client
- **Web production:** Build Vite → Nginx con SPA fallback y proxy `/api`

Ver [DESPLIEGUE.md](DESPLIEGUE.md) para configuración de producción.
