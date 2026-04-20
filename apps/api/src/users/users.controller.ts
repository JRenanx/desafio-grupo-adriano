import { Controller, Put, Get, Body, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Obter dados do próprio usuário' })
  @ApiResponse({ status: 200, description: 'Dados do usuário retornados' })
  async getProfile(@CurrentUser('id') userId: string) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return {
      name: user.name,
      cpf: user.cpf,
      email: user.email,
      phone: user.phone,
    };
  }

  @Put('me')
  @ApiOperation({ summary: 'Atualizar dados do próprio usuário' })
  @ApiResponse({ status: 200, description: 'Dados atualizados com sucesso' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() data: { email?: string; phone?: string },
  ) {
    const updatedUser = await this.usersService.updateUser(userId, data);
    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
    };
  }
}

