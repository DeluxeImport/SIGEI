import { PrismaClient, PrioridadTicket } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding: datos esenciales del sistema...');

  // Permisos (catálogo de autorización del sistema)
  const permisos = [
    { codigo: 'usuarios.ver', descripcion: 'Ver usuarios' },
    { codigo: 'usuarios.crear', descripcion: 'Crear usuarios' },
    { codigo: 'usuarios.editar', descripcion: 'Editar usuarios' },
    { codigo: 'usuarios.eliminar', descripcion: 'Eliminar usuarios' },
    { codigo: 'roles.gestionar', descripcion: 'Gestionar roles y permisos' },
    { codigo: 'equipos.ver', descripcion: 'Ver equipos' },
    { codigo: 'equipos.crear', descripcion: 'Crear equipos' },
    { codigo: 'equipos.editar', descripcion: 'Editar equipos' },
    { codigo: 'equipos.eliminar', descripcion: 'Eliminar equipos' },
    { codigo: 'equipos.estado', descripcion: 'Cambiar estado de equipos' },
    { codigo: 'equipos.importar', descripcion: 'Importar equipos masivamente' },
    { codigo: 'catalogos.gestionar', descripcion: 'Gestionar catálogos' },
    { codigo: 'tickets.ver', descripcion: 'Ver tickets' },
    { codigo: 'tickets.crear', descripcion: 'Crear tickets' },
    { codigo: 'tickets.asignar', descripcion: 'Asignar tickets' },
    { codigo: 'tickets.atender', descripcion: 'Atender y cerrar tickets asignados' },
    { codigo: 'tickets.gestionar', descripcion: 'Gestionar todos los tickets' },
    { codigo: 'mantenimiento.gestionar', descripcion: 'Gestionar mantenimiento preventivo' },
    { codigo: 'reportes.ver', descripcion: 'Ver reportes y KPIs' },
    { codigo: 'auditoria.ver', descripcion: 'Ver auditoría' },
  ];

  for (const p of permisos) {
    await prisma.permiso.upsert({ where: { codigo: p.codigo }, update: {}, create: p });
  }
  console.log('✓ Permisos');

  const todosPermisos = await prisma.permiso.findMany();
  const permisoPorCodigo = (codigo: string) => todosPermisos.find(p => p.codigo === codigo)!;

  // Roles (modelo RBAC base)
  const adminRol = await prisma.rol.upsert({
    where: { nombre: 'Administrador' },
    update: {},
    create: {
      nombre: 'Administrador',
      descripcion: 'Acceso total al sistema',
      permisos: { create: todosPermisos.map(p => ({ permisoId: p.id })) },
    },
  });

  await prisma.rol.upsert({
    where: { nombre: 'Supervisor' },
    update: {},
    create: {
      nombre: 'Supervisor',
      descripcion: 'Supervisión general',
      permisos: {
        create: [
          'equipos.ver', 'equipos.editar', 'equipos.estado',
          'catalogos.gestionar', 'tickets.ver', 'tickets.asignar',
          'tickets.gestionar', 'mantenimiento.gestionar', 'reportes.ver',
          'usuarios.ver',
        ].map(c => ({ permisoId: permisoPorCodigo(c).id })),
      },
    },
  });

  await prisma.rol.upsert({
    where: { nombre: 'Gestor Inventario' },
    update: {},
    create: {
      nombre: 'Gestor Inventario',
      descripcion: 'Gestión de equipos e inventario',
      permisos: {
        create: [
          'equipos.ver', 'equipos.crear', 'equipos.editar', 'equipos.estado',
          'equipos.importar', 'catalogos.gestionar', 'tickets.ver',
          'tickets.crear', 'reportes.ver',
        ].map(c => ({ permisoId: permisoPorCodigo(c).id })),
      },
    },
  });

  await prisma.rol.upsert({
    where: { nombre: 'Técnico' },
    update: {},
    create: {
      nombre: 'Técnico',
      descripcion: 'Atención de tickets y mantenimiento',
      permisos: {
        create: [
          'equipos.ver', 'equipos.estado', 'tickets.ver',
          'tickets.crear', 'tickets.atender',
        ].map(c => ({ permisoId: permisoPorCodigo(c).id })),
      },
    },
  });

  await prisma.rol.upsert({
    where: { nombre: 'Solicitante' },
    update: {},
    create: {
      nombre: 'Solicitante',
      descripcion: 'Puede crear tickets de sus equipos',
      permisos: {
        create: [
          'equipos.ver', 'tickets.ver', 'tickets.crear',
        ].map(c => ({ permisoId: permisoPorCodigo(c).id })),
      },
    },
  });
  console.log('✓ Roles');

  // SLAs por prioridad
  const slas = [
    { prioridad: 'BAJA' as PrioridadTicket, nombre: 'SLA Baja', tiempoRespuestaHoras: 48, tiempoResolucionHoras: 120 },
    { prioridad: 'MEDIA' as PrioridadTicket, nombre: 'SLA Media', tiempoRespuestaHoras: 24, tiempoResolucionHoras: 72 },
    { prioridad: 'ALTA' as PrioridadTicket, nombre: 'SLA Alta', tiempoRespuestaHoras: 8, tiempoResolucionHoras: 24 },
    { prioridad: 'CRITICA' as PrioridadTicket, nombre: 'SLA Crítica', tiempoRespuestaHoras: 2, tiempoResolucionHoras: 8 },
  ];
  for (const sla of slas) {
    await prisma.sLA.upsert({ where: { prioridad: sla.prioridad }, update: {}, create: sla });
  }
  console.log('✓ SLAs');

  // Usuario administrador inicial — credenciales por entorno (NO hardcodear)
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@sigei.pe';
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error('Define ADMIN_PASSWORD en el entorno (.env) antes de ejecutar el seed.');
  }

  await prisma.usuario.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      nombres: 'Administrador',
      apellidos: 'SIGEI',
      email: adminEmail,
      passwordHash: await argon2.hash(adminPassword),
      rolId: adminRol.id,
      activo: true,
    },
  });
  console.log(`✓ Usuario administrador: ${adminEmail}`);

  console.log('\n✅ Seed esencial completado');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
