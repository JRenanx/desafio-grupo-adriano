import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';
import { DepositDto } from './dto/deposit.dto';
import { TransferDto } from './dto/transfer.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Transações')
@ApiBearerAuth()
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('deposit')
  @ApiOperation({ summary: 'Realizar depósito' })
  @ApiResponse({ status: 201, description: 'Depósito realizado' })
  async deposit(
    @CurrentUser('id') userId: string,
    @Body() dto: DepositDto,
  ) {
    return this.transactionsService.deposit(userId, dto.amount);
  }

  @Post('transfer')
  @ApiOperation({ summary: 'Transferência por número de conta' })
  @ApiResponse({ status: 201, description: 'Transferência realizada' })
  @ApiResponse({ status: 400, description: 'Saldo insuficiente ou auto-transferência' })
  @ApiResponse({ status: 404, description: 'Conta de destino não encontrada' })
  async transfer(
    @CurrentUser('id') userId: string,
    @Body() dto: TransferDto,
  ) {
    return this.transactionsService.transfer(
      userId,
      dto.accountNumber,
      dto.bankCode,
      dto.amount,
    );
  }

  @Post(':id/reverse')
  @ApiOperation({ summary: 'Estornar transação' })
  @ApiResponse({ status: 201, description: 'Estorno realizado' })
  @ApiResponse({ status: 400, description: 'Transação já estornada' })
  @ApiResponse({ status: 403, description: 'Apenas o remetente pode estornar' })
  async reverse(
    @CurrentUser('id') userId: string,
    @Param('id') transactionId: string,
  ) {
    return this.transactionsService.reverse(transactionId, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Histórico de transações' })
  @ApiResponse({ status: 200, description: 'Lista de transações' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async history(
    @CurrentUser('id') userId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('search') search?: string,
  ) {
    return this.transactionsService.getHistory(userId, page, limit, {
      startDate,
      endDate,
      search,
    });
  }
}
