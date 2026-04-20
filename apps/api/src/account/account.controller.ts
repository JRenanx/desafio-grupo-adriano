import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { AccountService } from './account.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Conta')
@ApiBearerAuth()
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar dados da conta' })
  @ApiResponse({ status: 200, description: 'Dados da conta retornados' })
  async getAccount(@CurrentUser('id') userId: string) {
    return this.accountService.getAccountByUserId(userId);
  }

  @Get('lookup')
  @ApiOperation({ summary: 'Buscar conta por número e banco (para tela de confirmação)' })
  @ApiResponse({ status: 200, description: 'Dados do titular retornados' })
  @ApiResponse({ status: 404, description: 'Conta não encontrada' })
  @ApiQuery({ name: 'accountNumber', example: '12345678-9' })
  @ApiQuery({ name: 'bankCode', example: '425' })
  async lookupAccount(
    @Query('accountNumber') accountNumber: string,
    @Query('bankCode') bankCode: string,
  ) {
    return this.accountService.lookupAccount(accountNumber, bankCode);
  }
}
