import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Carteira')
@ApiBearerAuth()
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar saldo da carteira' })
  @ApiResponse({ status: 200, description: 'Saldo retornado' })
  async getBalance(@CurrentUser('id') userId: string) {
    return this.walletService.getWalletByUserId(userId);
  }
}
