# Guía de desarrollo

## Configuración del entorno

### 1. Variables de entorno

Copia `.env.example` a `.env` en la raíz del proyecto. Los servicios Docker y la API leen este archivo.

Variables críticas para desarrollo:

```env
DATABASE_URL=postgresql://sigei:sigei_pass@localhost:5432/sigei
REDIS_URL=redis://:redis_pass@localhost:6379
ADMIN_PASSWORD=UnaClaveSegura123!
JWT_SECRET=dev_secret_minimo_32_caracteres!!
JWT_REFRESH_SECRET=dev_refresh_minimo_32_caracteres!
```

### 2. Infraestructura con Docker

```bash
docker compose up -d postgres redis minio mailhog
```

### 3. API

```bash
cd api
npm ci
npx prisma generate
npx prisma migrate dev
npm run prisma:seed   # requiere ADMIN_PASSWORD en .env
npm run start:dev
```

La API escucha en `http://localhost:3000`. Hot-reload activo.

### 4. Frontend

```bash
cd web
npm ci
npm run dev
```

Frontend en `http://localhost:5173`.

---

## Convenciones de código

### Backend (NestJS)

- Un módulo por dominio: `*.module.ts`, `*.controller.ts`, `*.service.ts`
- DTOs con `class-validator` y decoradores Swagger en campos públicos
- Permisos con `@RequirePermissions('recurso.accion')`
- Usuario actual con `@CurrentUser('sub') userId: string`
- Respuestas envueltas automáticamente por `TransformInterceptor`
- Paginación con utilidad `paginationParams` / `paginate`

### Frontend (React)

- Páginas en `src/pages/<modulo>/`
- Componentes compartidos en `src/components/`
- Tipos en `src/types/`
- Llamadas API via `api` de `@/lib/api` y helper `unwrap`
- Rutas lazy-loaded en `App.tsx`
- Estilos con Tailwind + clases utilitarias del proyecto (`sidebar-link`, etc.)

### Nomenclatura

| Elemento | Convención |
|----------|------------|
| Archivos TS | kebab-case |
| Componentes React | PascalCase |
| Endpoints API | kebab-case en español (`/mantenimientos`) |
| Permisos | `recurso.accion` en español |

---

## Prisma

```bash
# Regenerar client tras cambios en schema
npx prisma generate

# Crear migración
npx prisma migrate dev --name descripcion_cambio

# Explorar datos
npm run prisma:studio

# Reset completo (¡destructivo!)
npm run prisma:reset
```

---

## Tests

```bash
cd api
npm run test          # unitarios
npm run test:cov      # con cobertura
```

Los tests usan Jest con archivos `*.spec.ts` junto al código fuente.

---

## Lint

```bash
cd api && npm run lint
cd web && npm run lint
```

ESLint con `@typescript-eslint` y `eslint-plugin-sonarjs`.

---

## Swagger

Con la API en ejecución, abre `http://localhost:3000/api/docs`.

Para probar endpoints autenticados:

1. Haz login via `POST /auth/login`
2. Copia el `accessToken`
3. Click en **Authorize** e ingresa `Bearer <token>`

---

## WebSocket (notificaciones)

El gateway Socket.IO requiere token JWT en el handshake. Configura `VITE_WS_URL` apuntando al mismo host que la API.

---

## MailHog (desarrollo)

Correos salientes se capturan en `http://localhost:8025`. SMTP en puerto `1025` sin autenticación.

---

## MinIO (desarrollo)

- API S3: `http://localhost:9000`
- Consola web: `http://localhost:9001`
- Credenciales: ver `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` en `.env`

El bucket `sigei` debe existir; la API lo crea al iniciar si no está presente.

---

## Flujo de trabajo Git

```bash
git checkout -b feature/mi-cambio
# ... commits ...
git push -u origin feature/mi-cambio
# Abrir Pull Request en GitHub
```

### Commits

Usa mensajes descriptivos en español o inglés, enfocados en el **porqué**:

```
fix: corregir refresh token en peticiones concurrentes
feat: exportar tickets a Excel con filtros activos
```

---

## Solución de problemas

| Problema | Solución |
|----------|----------|
| `ADMIN_PASSWORD` requerido en seed | Definir en `.env` antes de `prisma:seed` |
| Error 400 en filtros vacíos | El frontend limpia params vacíos; verificar query string |
| Prisma client desactualizado | `npx prisma generate` |
| CORS bloqueado | Verificar `FRONTEND_URL` en `.env` |
| Redis connection refused | `docker compose up -d redis` |
| Vite lento al reiniciar | Usar volumen `web_vite_cache` en Docker Compose |
