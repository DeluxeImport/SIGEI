import {
  Injectable, UnauthorizedException, BadRequestException, NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';
import { authenticator } from 'otplib';
import { LoginDto } from './dto/login.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  rol: string;
  permisos: string[];
}

const USUARIO_NO_ENCONTRADO = 'Usuario no encontrado';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.prisma.usuario.findFirst({
      where: { email, deletedAt: null },
      include: { rol: { include: { permisos: { include: { permiso: true } } } } },
    });
    if (!user) throw new UnauthorizedException('Credenciales incorrectas');
    if (!user.activo) throw new UnauthorizedException('Cuenta desactivada');

    if (user.bloqueadoHasta && user.bloqueadoHasta > new Date()) {
      throw new UnauthorizedException('Cuenta bloqueada temporalmente por intentos fallidos');
    }

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      const intentos = user.intentosFallidos + 1;
      const bloqueo = intentos >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
      await this.prisma.usuario.update({
        where: { id: user.id },
        data: { intentosFallidos: intentos, bloqueadoHasta: bloqueo },
      });
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    await this.prisma.usuario.update({
      where: { id: user.id },
      data: { intentosFallidos: 0, bloqueadoHasta: null, ultimoAcceso: new Date() },
    });

    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);
    return this.generateTokens(user);
  }

  async refreshToken(token: string) {
    try {
      const payload = this.jwt.verify<JwtPayload>(token, {
        secret: this.config.get('JWT_REFRESH_SECRET'),
      });
      const user = await this.prisma.usuario.findFirst({
        where: { id: payload.sub, activo: true, deletedAt: null },
        include: { rol: { include: { permisos: { include: { permiso: true } } } } },
      });
      if (!user) throw new UnauthorizedException(USUARIO_NO_ENCONTRADO);
      return this.generateTokens(user);
    } catch {
      throw new UnauthorizedException('Refresh token inválido');
    }
  }

  async getProfile(userId: string) {
    return this.prisma.usuario.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true, nombres: true, apellidos: true, email: true,
        telefono: true, activo: true, twoFactorEnabled: true,
        ultimoAcceso: true, createdAt: true,
        rol: { select: { id: true, nombre: true } },
        area: { select: { id: true, nombre: true } },
      },
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.usuario.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(USUARIO_NO_ENCONTRADO);

    const valid = await argon2.verify(user.passwordHash, currentPassword);
    if (!valid) throw new BadRequestException('Contraseña actual incorrecta');

    if (newPassword.length < 8) throw new BadRequestException('La contraseña debe tener al menos 8 caracteres');

    const hash = await argon2.hash(newPassword);
    await this.prisma.usuario.update({ where: { id: userId }, data: { passwordHash: hash } });
    return { message: 'Contraseña actualizada correctamente' };
  }

  async setup2FA(userId: string) {
    const user = await this.prisma.usuario.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(USUARIO_NO_ENCONTRADO);
    if (user.twoFactorEnabled) throw new BadRequestException('2FA ya está activado');

    const secret = authenticator.generateSecret();
    await this.prisma.usuario.update({ where: { id: userId }, data: { twoFactorSecret: secret } });

    const uri = authenticator.keyuri(user.email, 'SIGEI', secret);
    return { uri };
  }

  async verify2FA(userId: string, code: string) {
    const user = await this.prisma.usuario.findUnique({ where: { id: userId } });
    if (!user?.twoFactorSecret) throw new BadRequestException('2FA no configurado');

    const valid = authenticator.check(code, user.twoFactorSecret);
    if (!valid) throw new BadRequestException('Código inválido');

    await this.prisma.usuario.update({ where: { id: userId }, data: { twoFactorEnabled: true } });
    return { message: '2FA activado correctamente' };
  }

  async disable2FA(userId: string) {
    await this.prisma.usuario.update({
      where: { id: userId },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });
    return { message: '2FA desactivado' };
  }

  private async generateTokens(user: { id: string; email: string; rol: { nombre: string; permisos: { permiso: { codigo: string } }[] } }) {
    const permisos = user.rol.permisos.map(rp => rp.permiso.codigo);
    const payload: JwtPayload = { sub: user.id, email: user.email, rol: user.rol.nombre, permisos };

    const accessToken = this.jwt.sign(payload);
    const refreshToken = this.jwt.sign(payload, {
      secret: this.config.get('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES', '7d'),
    });

    return { accessToken, refreshToken, tokenType: 'Bearer' };
  }
}
