# Modelo de datos

Schema definido en `api/prisma/schema.prisma`. Base de datos: **PostgreSQL 16**.

---

## Diagrama entidad-relación (simplificado)

```mermaid
erDiagram
    Usuario ||--o{ Equipo : responsable
    Usuario }o--|| Rol : tiene
    Rol ||--o{ RolPermiso : contiene
    Permiso ||--o{ RolPermiso : asignado
    Usuario ||--o{ Ticket : solicita
    Usuario ||--o{ Ticket : atiende
    Equipo ||--o{ Ticket : genera
    Equipo }o--|| Categoria : clasifica
    Equipo }o--o| Ubicacion : ubicado
    Equipo }o--o| Proveedor : adquirido
    Equipo ||--o{ HistorialEquipo : registra
    Ticket ||--o{ TicketComentario : contiene
    Ticket }o--o| SLA : cumple
    Equipo ||--o{ MantenimientoProgramado : programa
    Usuario ||--o{ Notificacion : recibe
    Usuario ||--o{ AuditLog : ejecuta
```

---

## Entidades principales

### Usuario

| Campo | Tipo | Notas |
|-------|------|-------|
| `email` | String | Único, login |
| `passwordHash` | String | Argon2 |
| `rolId` | FK → Rol | RBAC |
| `areaId` | FK → Area | Opcional |
| `twoFactorEnabled` | Boolean | 2FA TOTP |
| `intentosFallidos` | Int | Bloqueo tras 5 |
| `bloqueadoHasta` | DateTime? | 15 min de bloqueo |
| `deletedAt` | DateTime? | Soft delete |

### Equipo

| Campo | Tipo | Notas |
|-------|------|-------|
| `codigoInventario` | String | Único, identificador principal |
| `codigoQR` | String? | Único, generado automáticamente |
| `estado` | EstadoEquipo | ACTIVO, INACTIVO, EN_REPARACION |
| `condicion` | CondicionEquipo | NUEVO, BUENO, REGULAR, MALO, DADO_DE_BAJA |
| `valorAdquisicion` | Decimal(12,2) | Moneda default PEN |
| `garantiaFin` | DateTime? | Alertas en dashboard |
| `fechaBaja` / `motivoBaja` | — | Baja lógica |

### Ticket

| Campo | Tipo | Notas |
|-------|------|-------|
| `codigo` | String | Único, autogenerado |
| `tipo` | TipoTicket | INCIDENCIA, MANT_PREVENTIVO, REPARACION, TRASLADO, BAJA |
| `prioridad` | PrioridadTicket | BAJA, MEDIA, ALTA, CRITICA |
| `estado` | EstadoTicket | Flujo de mesa de ayuda |
| `fechaLimite` | DateTime? | Calculada desde SLA |
| `costo` | Decimal(10,2)? | Costo de reparación |

### MantenimientoProgramado

| Campo | Tipo | Notas |
|-------|------|-------|
| `equipoId` / `categoriaId` | FK? | Por equipo o por categoría |
| `frecuencia` | Enum | SEMANAL … ANUAL, PERSONALIZADA |
| `proximaFecha` | DateTime | Próxima ejecución |
| `generaTicketAutomatico` | Boolean | Default true |

---

## Enums

### EstadoEquipo
`ACTIVO` | `INACTIVO` | `EN_REPARACION`

### CondicionEquipo
`NUEVO` | `BUENO` | `REGULAR` | `MALO` | `DADO_DE_BAJA`

### TipoTicket
`INCIDENCIA` | `MANT_PREVENTIVO` | `REPARACION` | `TRASLADO` | `BAJA`

### PrioridadTicket
`BAJA` | `MEDIA` | `ALTA` | `CRITICA`

### EstadoTicket
`ABIERTO` | `ASIGNADO` | `EN_PROCESO` | `EN_ESPERA` | `RESUELTO` | `CERRADO` | `RECHAZADO`

### TipoUbicacion
`SEDE` | `PISO` | `AREA`

### TipoEvento (HistorialEquipo)
`CAMBIO_ESTADO` | `TRASLADO` | `ASIGNACION` | `EDICION` | `BAJA`

### TipoAdjunto
`EQUIPO` | `TICKET` | `COMENTARIO`

---

## Índices relevantes

- `Equipo`: estado, categoriaId, ubicacionId, codigoInventario, garantiaFin, deletedAt
- `Ticket`: estado, prioridad, equipoId, tecnicoId, fechaLimite
- `AuditLog`: usuarioId, entidad, createdAt
- `Notificacion`: usuarioId, leida, createdAt

---

## Migraciones

Las migraciones Prisma están en `api/prisma/migrations/`. Para aplicar:

```bash
# Desarrollo (crea migración si hay cambios)
npx prisma migrate dev

# Producción
npx prisma migrate deploy
```

---

## Seed

El script `api/prisma/seed.ts` inserta:

1. 20 permisos del sistema
2. 5 roles con permisos asignados
3. 4 SLAs (uno por prioridad)
4. Usuario administrador (requiere `ADMIN_PASSWORD` en entorno)

```bash
ADMIN_PASSWORD=clave_segura npm run prisma:seed
```
