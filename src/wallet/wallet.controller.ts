import { Controller, Get, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';

@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getWallet(@Req() req: any, @Query('userId') fallbackId?: string) {
    const userId = req.user?.userId ?? fallbackId;
    return this.walletService.getWallet(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('transactions')
  async getTransactions(@Req() req: any, @Query('userId') fallbackId?: string) {
    const userId = req.user?.userId ?? fallbackId;
    return this.walletService.getTransactions(userId);
  }

  /** Operator only: the target user is named in the body, never taken from the caller. */
  @UseGuards(AdminGuard)
  @Post('award')
  async awardTokens(
    @Body() body: { userId: string; amount: number; reason: string },
  ) {
    const userId = body.userId;
    return this.walletService.awardTokens(userId, body.amount, body.reason);
  }
}
