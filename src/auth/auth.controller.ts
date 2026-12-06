import { Body, Controller, Get, Param, Post, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

class WalletAuthDto {
  @IsString()
  walletAddress: string;

  @IsBoolean()
  @IsOptional()
  isSmartWallet?: boolean;
}

class SiweVerifyDto {
  @IsString()
  message: string;

  @IsString()
  signature: string;
}

class ResearchAuthDto {
  /** Ignored: research mode applies to the logged-in user. Kept so older clients still validate. */
  @IsString()
  @IsOptional()
  userId?: string;

  @IsString()
  inviteCode: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Step 1: Frontend requests a one-time nonce before signing.
   */
  @Get('nonce')
  getNonce() {
    return { nonce: this.authService.generateNonce() };
  }

  /**
   * Step 2: Frontend sends the signed SIWE message + signature.
   * Returns the authenticated user + JWT.
   */
  @Post('verify')
  async verifySiwe(@Body() dto: SiweVerifyDto) {
    return this.authService.verifySiwe(dto.message, dto.signature);
  }

  /**
   * Legacy wallet auth (dev mode only).
   * Disabled in production — use SIWE verify instead.
   */
  @Post('wallet')
  async walletAuth(@Body() dto: WalletAuthDto) {
    if (process.env.NODE_ENV === 'production') {
      throw new ForbiddenException('This endpoint is disabled in production. Use SIWE authentication.');
    }
    const user = await this.authService.findOrCreateUser(
      dto.walletAddress,
      dto.isSmartWallet ?? false,
    );
    return { user, token: `mock-jwt-${user.id}` };
  }

  /** Research mode applies only to the logged-in user, never to an id in the body. */
  @UseGuards(JwtAuthGuard)
  @Post('research')
  async activateResearch(@Req() req: any, @Body() dto: ResearchAuthDto) {
    const user = await this.authService.activateResearchMode(
      req.user.userId,
      dto.inviteCode,
    );
    if (!user) {
      return { error: 'Invalid invite code' };
    }
    return { user };
  }

  /**
   * Create a guest account (no wallet needed).
   * Returns a user + JWT so the guest can answer questionnaires.
   */
  @Post('guest')
  async guestAuth() {
    return this.authService.createGuestUser();
  }

  /**
   * Get the current authenticated user's profile.
   * Protected by JWT guard.
   */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@Req() req: any) {
    return this.authService.getUserById(req.user.userId);
  }

  /**
   * A user's record holds their wallet address and demographics, so only
   * the user themselves may read it.
   */
  @UseGuards(JwtAuthGuard)
  @Get('user/:id')
  async getUser(@Req() req: any, @Param('id') id: string) {
    if (id !== req.user.userId) throw new ForbiddenException();
    return this.authService.getUserById(id);
  }
}
