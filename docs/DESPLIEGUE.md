# Guía de despliegue

## Requisitos de producción

| Componente | Versión mínima |
|------------|----------------|
| Node.js | 20 LTS |
| PostgreSQL | 16 |
| Redis | 7 |
| Almacenamiento S3 | MinIO o AWS S3 compatible |
| SMTP | Servidor de correo real |
| Reverse proxy | Nginx, Caddy o Cloudflare |

---

## Variables de entorno (producción)

Copia `.env.example` y configura **todos** los valores. Nunca uses valores por defecto en producción.

### Obligatorias

```env
NODE_ENV=production

# Base de datos
DATABASE_URL=postgresql://user:STRONG_PASS@db-host:5432/sigei

# Redis
REDIS_URL=redis://:STRONG_PASS@redis-host:6379

# JWT — generar secretos aleatorios de 64+ caracteres
JWT_SECRET=<openssl rand -hex 32>
JWT_REFRESH_SECRET=<openssl rand -hex 32>
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

# Admin (solo para seed inicial)
ADMIN_EMAIL=admin@empresa.com
ADMIN_PASSWORD=<contraseña fuerte>

# MinIO / S3
MINIO_ENDPOINT=s3.empresa.com
MINIO_PORT=443
MINIO_USE_SSL=true
MINIO_ACCESS_KEY=<access-key>
MINIO_SECRET_KEY=<secret-key>
MINIO_BUCKET=sigei-prod

# SMTP
SMTP_HOST=smtp.empresa.com
SMTP_PORT=587
SMTP_USER=noreply@empresa.com
SMTP_PASS=<smtp-password>
SMTP_FROM=SIGEI <noreply@empresa.com>

# App
FRONTEND_URL=https://sigei.empresa.com
PORT=3000

# Frontend (build time)
VITE_API_URL=https://sigei.empresa.com
VITE_WS_URL=https://sigei.empresa.com
```

---

## Build con Docker (recomendado)

### API — stage production

```bash
cd api
docker build --target production -t sigei-api:latest .
```

El Dockerfile de producción:

- Instala solo dependencias de producción
- Copia `dist/` compilado y Prisma client
- Ejecuta `node dist/main`

### Web — stage production

```bash
cd web
docker build --target production \
  --build-arg VITE_API_URL=https://sigei.empresa.com \
  --build-arg VITE_WS_URL=https://sigei.empresa.com \
  -t sigei-web:latest .
```

Sirve archivos estáticos con Nginx. El `nginx.conf` incluye:

- SPA fallback (`try_files`)
- Proxy `/api` → backend
- Cache de assets estáticos (1 año)

---

## Migraciones en producción

Ejecutar **antes** de levantar la nueva versión de la API:

```bash
docker run --rm \
  -e DATABASE_URL="postgresql://..." \
  sigei-api:latest \
  npx prisma migrate deploy
```

Seed inicial (solo una vez):

```bash
docker run --rm \
  -e DATABASE_URL="..." \
  -e ADMIN_PASSWORD="..." \
  -e ADMIN_EMAIL="admin@empresa.com" \
  sigei-api:latest \
  npx ts-node --transpile-only prisma/seed.ts
```

---

## Docker Compose — ejemplo producción

Ejemplo simplificado (sin incluir reverse proxy TLS):

```yaml
services:
  api:
    image: sigei-api:latest
    restart: always
    env_file: .env
    depends_on:
      - postgres
      - redis
    ports:
      - "3000:3000"

  web:
    image: sigei-web:latest
    restart: always
    ports:
      - "80:80"
    depends_on:
      - api

  postgres:
    image: postgres:16-alpine
    restart: always
    volumes:
      - pgdata:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: sigei
      POSTGRES_USER: sigei
      POSTGRES_PASSWORD: ${DB_PASSWORD}

  redis:
    image: redis:7-alpine
    restart: always
    command: redis-server --requirepass ${REDIS_PASSWORD}

volumes:
  pgdata:
```

---

## Cloudflare / Reverse proxy

La API está preparada para operar detrás de proxy:

```typescript
app.set('trust proxy', 1);
```

Esto permite:

- Rate limiting por IP real (`CF-Connecting-IP` / `X-Forwarded-For`)
- Logs de auditoría con IP correcta

Configura en Cloudflare:

- SSL/TLS: Full (strict)
- WebSockets: habilitado (notificaciones)
- Cache: solo assets estáticos del frontend, **no** `/api/*`

---

## Checklist pre-producción

- [ ] `JWT_SECRET` y `JWT_REFRESH_SECRET` únicos y seguros
- [ ] `ADMIN_PASSWORD` fuerte; cambiar tras primer login
- [ ] PostgreSQL con backups automáticos
- [ ] Redis con contraseña
- [ ] MinIO/S3 con bucket privado y credenciales rotadas
- [ ] SMTP configurado y probado
- [ ] `FRONTEND_URL` coincide con dominio real (CORS)
- [ ] HTTPS en todo el tráfico
- [ ] Migraciones aplicadas (`prisma migrate deploy`)
- [ ] Health check del API respondiendo en `/api/v1/...`
- [ ] Swagger deshabilitado o protegido en producción (opcional)

---

## Monitoreo sugerido

| Métrica | Fuente |
|---------|--------|
| Latencia API | Reverse proxy / APM |
| Errores 5xx | Logs NestJS |
| Cola BullMQ | Redis CLI / Bull Board |
| Espacio MinIO | Consola S3 |
| Mantenimientos pendientes | Cron log a las 08:00 |
| SLAs vencidos | Query tickets con `fechaLimite < now()` |

---

## Actualización (rolling)

1. Backup de PostgreSQL
2. Build nuevas imágenes
3. `prisma migrate deploy`
4. Desplegar API (zero-downtime con múltiples réplicas)
5. Desplegar Web (assets estáticos)
6. Verificar login, dashboard y WebSocket

---

## Rollback

1. Restaurar imagen Docker anterior
2. Si la migración fue destructiva, restaurar backup de BD
3. Prisma no soporta rollback automático de migraciones — planificar migraciones reversibles
