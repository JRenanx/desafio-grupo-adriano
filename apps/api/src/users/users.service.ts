import { Injectable } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { User } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findById(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findByEmail(email);
  }

  async findByIdWithWallet(id: string) {
    return this.usersRepository.findByIdWithWallet(id);
  }

  async updateUser(id: string, data: { email?: string; phone?: string }): Promise<User> {
    return this.usersRepository.update(id, data);
  }
}
