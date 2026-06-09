# Referencia de la API

Base URL: `http://localhost:3000/api/v1`

Documentación interactiva: `http://localhost:3000/api/docs` (Swagger)

---

## Autenticación

Todos los endpoints (excepto los marcados como públicos) requieren header:

```
Authorization: Bearer <accessToken>
```

### Endpoints públicos

| Método | Ruta | Descripción | Rate limit |
|--------|------|-------------|------------|
| `POST` | `/auth/login` | Iniciar sesión | 5/min |
| `POST` | `/auth/refresh` | Renovar access token | — |

### Endpoints protegidos (Auth)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/auth/me` | Perfil del usuario actual |
| `POST` | `/auth/change-password` | Cambiar contraseña |
| `POST` | `/auth/logout` | Cerrar sesión (client-side) |
| `POST` | `/auth/2fa/setup` | Generar secreto TOTP + URI |
| `POST` | `/auth/2fa/verify` | Activar 2FA con código |
| `POST` | `/auth/2fa/disable` | Desactivar 2FA |

### Login — request/response

**Request:**
```json
{
  "email": "admin@tu-dominio.com",
  "password": "********"
}
```

**Response:**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": "clx...",
      "nombres": "Administrador",
      "email": "admin@tu-dominio.com",
      "rol": { "nombre": "Administrador" },
      "permisos": ["usuarios.ver", "equipos.ver", "..."]
    }
  }
}
```

---

## Usuarios

Permisos: `usuarios.ver`, `usuarios.crear`, `usuarios.editar`, `usuarios.eliminar`

| Método | Ruta | Permiso | Descripción |
|--------|------|---------|-------------|
| `GET` | `/usuarios` | ver | Listado paginado |
| `GET` | `/usuarios/:id` | ver | Detalle |
| `POST` | `/usuarios` | crear | Crear usuario |
| `PUT` | `/usuarios/:id` | editar | Actualizar |
| `DELETE` | `/usuarios/:id` | eliminar | Baja lógica |
| `PATCH` | `/usuarios/:id/toggle-activo` | editar | Activar/desactivar |

---

## Roles

Permiso: `roles.gestionar`

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/roles` | Listar roles |
| `GET` | `/roles/permisos` | Catálogo de permisos |
| `GET` | `/roles/:id` | Detalle con permisos |
| `POST` | `/roles` | Crear rol |
| `PUT` | `/roles/:id/permisos` | Actualizar permisos del rol |

### Catálogo de permisos

| Código | Descripción |
|--------|-------------|
| `usuarios.ver` | Ver usuarios |
| `usuarios.crear` | Crear usuarios |
| `usuarios.editar` | Editar usuarios |
| `usuarios.eliminar` | Eliminar usuarios |
| `roles.gestionar` | Gestionar roles y permisos |
| `equipos.ver` | Ver equipos |
| `equipos.crear` | Crear equipos |
| `equipos.editar` | Editar equipos |
| `equipos.eliminar` | Eliminar equipos |
| `equipos.estado` | Cambiar estado de equipos |
| `equipos.importar` | Importar equipos masivamente |
| `catalogos.gestionar` | Gestionar catálogos |
| `tickets.ver` | Ver tickets |
| `tickets.crear` | Crear tickets |
| `tickets.asignar` | Asignar tickets |
| `tickets.atender` | Atender tickets asignados |
| `tickets.gestionar` | Gestionar todos los tickets |
| `mantenimiento.gestionar` | Gestionar mantenimiento preventivo |
| `reportes.ver` | Ver reportes y KPIs |
| `auditoria.ver` | Ver auditoría |

---

## Equipos

| Método | Ruta | Permiso | Descripción |
|--------|------|---------|-------------|
| `GET` | `/equipos` | `equipos.ver` | Listado con filtros y paginación |
| `GET` | `/equipos/qr/:codigo` | `equipos.ver` | Buscar por código QR |
| `GET` | `/equipos/:id` | `equipos.ver` | Detalle completo |
| `GET` | `/equipos/:id/historial` | `equipos.ver` | Historial de eventos |
| `GET` | `/equipos/:id/qr` | `equipos.ver` | Generar imagen QR |
| `POST` | `/equipos` | `equipos.crear` | Registrar equipo |
| `PUT` | `/equipos/:id` | `equipos.editar` | Actualizar |
| `PATCH` | `/equipos/:id/estado` | `equipos.estado` | Cambiar estado |
| `DELETE` | `/equipos/:id` | `equipos.eliminar` | Baja con motivo |

### Filtros de listado (`GET /equipos`)

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `page` | number | Página (default 1) |
| `limit` | number | Registros por página |
| `search` | string | Búsqueda por nombre/código/serie |
| `estado` | enum | `ACTIVO`, `INACTIVO`, `EN_REPARACION` |
| `categoriaId` | string | Filtrar por categoría |
| `ubicacionId` | string | Filtrar por ubicación |

### Crear equipo — campos principales

```json
{
  "codigoInventario": "EQ-2024-001",
  "nombre": "Laptop Dell Latitude 5540",
  "categoriaId": "clx...",
  "marca": "Dell",
  "modelo": "Latitude 5540",
  "numeroSerie": "ABC123",
  "condicion": "NUEVO",
  "ubicacionId": "clx...",
  "responsableId": "clx...",
  "proveedorId": "clx...",
  "fechaAdquisicion": "2024-01-15",
  "valorAdquisicion": 4500.00,
  "garantiaFin": "2027-01-15",
  "vidaUtilMeses": 60
}
```

---

## Tickets

| Método | Ruta | Permiso | Descripción |
|--------|------|---------|-------------|
| `GET` | `/tickets` | `tickets.ver` | Listado paginado |
| `GET` | `/tickets/kanban` | `tickets.ver` | Vista Kanban por estado |
| `GET` | `/tickets/:id` | `tickets.ver` | Detalle con comentarios |
| `POST` | `/tickets` | `tickets.crear` | Crear ticket |
| `PATCH` | `/tickets/:id/asignar` | `tickets.asignar` | Asignar técnico |
| `PATCH` | `/tickets/:id/estado` | `tickets.atender` / `tickets.gestionar` | Cambiar estado |
| `POST` | `/tickets/:id/comentarios` | según rol | Agregar comentario |

### Estados de ticket

`ABIERTO` → `ASIGNADO` → `EN_PROCESO` → `EN_ESPERA` → `RESUELTO` → `CERRADO` | `RECHAZADO`

### Prioridades y SLAs (sembrados)

| Prioridad | Respuesta | Resolución |
|-----------|-----------|------------|
| BAJA | 48 h | 120 h |
| MEDIA | 24 h | 72 h |
| ALTA | 8 h | 24 h |
| CRÍTICA | 2 h | 8 h |

---

## Mantenimiento

Permiso: `mantenimiento.gestionar`

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/mantenimientos` | Listar programaciones |
| `GET` | `/mantenimientos/:id` | Detalle |
| `POST` | `/mantenimientos` | Crear programación |
| `PUT` | `/mantenimientos/:id` | Actualizar |
| `DELETE` | `/mantenimientos/:id` | Eliminar |

Frecuencias: `SEMANAL`, `MENSUAL`, `TRIMESTRAL`, `SEMESTRAL`, `ANUAL`, `PERSONALIZADA`

---

## Catálogos

Permiso: `catalogos.gestionar` (escritura)

### Categorías — `/categorias`

Jerarquía con `parentId` opcional (árbol de categorías).

### Ubicaciones — `/ubicaciones`

Tipos: `SEDE`, `PISO`, `AREA`. Jerarquía con `parentId`.

### Proveedores — `/proveedores`

Campos: nombre, RUC (único), contacto, teléfono, email.

---

## KPIs y reportes

Permiso: `reportes.ver`

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/kpis/equipos` | Métricas de inventario |
| `GET` | `/kpis/mantenimiento` | Métricas de mantenimiento |
| `GET` | `/reportes/equipos/excel` | Exportar inventario Excel |
| `GET` | `/reportes/equipos/pdf` | Exportar inventario PDF |
| `GET` | `/reportes/tickets/excel` | Exportar tickets Excel |

---

## Notificaciones

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/notificaciones` | Listado del usuario |
| `GET` | `/notificaciones/no-leidas` | Contador no leídas |
| `PATCH` | `/notificaciones/:id/leer` | Marcar como leída |
| `PATCH` | `/notificaciones/leer-todas` | Marcar todas |

**WebSocket:** conectar a `VITE_WS_URL` con autenticación JWT para eventos en tiempo real.

---

## Auditoría

Permiso: `auditoria.ver`

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/auditoria` | Log paginado con filtros |

---

## Archivos

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/archivos/upload` | Subir archivo (multipart) |
| `GET` | `/archivos` | Listar por entidad |
| `GET` | `/archivos/:id/url` | URL firmada de descarga |
| `DELETE` | `/archivos/:id` | Eliminar adjunto |

---

## SLAs

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/slas` | Listar SLAs por prioridad |

---

## Códigos de error comunes

| HTTP | Significado |
|------|-------------|
| 400 | Validación fallida (DTO) |
| 401 | Token ausente, expirado o credenciales inválidas |
| 403 | Permiso insuficiente |
| 404 | Recurso no encontrado |
| 429 | Rate limit excedido |
| 500 | Error interno |

Formato de error:
```json
{
  "statusCode": 400,
  "message": ["campo debe ser un enum válido"],
  "error": "Bad Request"
}
```
