import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { PixService } from './pix.service';
import { CreatePixKeyDto } from './dto/create-pix-key.dto';
import { TransferPixDto } from './dto/transfer-pix.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('PIX')
@ApiBearerAuth()
@Controller('pix')
export class PixController {
  constructor(private readonly pixService: PixService) {}

  @Get('keys')
  @ApiOperation({ summary: 'Listar chaves PIX do usuário' })
  @ApiResponse({ status: 200, description: 'Lista de chaves PIX' })
  async listKeys(@CurrentUser('id') userId: string) {
    return this.pixService.listKeys(userId);
  }

  @Post('keys')
  @ApiOperation({ summary: 'Cadastrar nova chave PIX' })
  @ApiResponse({ status: 201, description: 'Chave PIX criada' })
  @ApiResponse({ status: 409, description: 'Chave já existente' })
  async createKey(
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePixKeyDto,
  ) {
    return this.pixService.createKey(userId, dto.type);
  }

  @Delete('keys/:id')
  @ApiOperation({ summary: 'Excluir chave PIX' })
  @ApiResponse({ status: 200, description: 'Chave excluída' })
  @ApiResponse({ status: 404, description: 'Chave não encontrada' })
  async deleteKey(
    @CurrentUser('id') userId: string,
    @Param('id') keyId: string,
  ) {
    return this.pixService.deleteKey(userId, keyId);
  }

  @Get('lookup')
  @ApiOperation({ summary: 'Buscar conta por chave PIX (para tela de confirmação)' })
  @ApiResponse({ status: 200, description: 'Dados do titular retornados' })
  @ApiResponse({ status: 404, description: 'Chave não encontrada' })
  @ApiQuery({ name: 'key', example: '12345678901', description: 'Valor da chave PIX' })
  async lookup(@Query('key') pixKey: string) {
    return this.pixService.lookupByPixKey(pixKey);
  }

  @Post('transfer')
  @ApiOperation({ summary: 'Transferência via PIX' })
  @ApiResponse({ status: 201, description: 'Transferência PIX realizada' })
  @ApiResponse({ status: 400, description: 'Saldo insuficiente ou transferência para si mesmo' })
  @ApiResponse({ status: 404, description: 'Chave PIX não encontrada' })
  async transfer(
    @CurrentUser('id') userId: string,
    @Body() dto: TransferPixDto,
  ) {
    return this.pixService.transfer(userId, dto.pixKey, dto.amount);
  }
}
