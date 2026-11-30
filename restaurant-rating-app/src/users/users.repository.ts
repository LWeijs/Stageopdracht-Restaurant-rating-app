import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from './user.entity.js';
import type { PublicUser } from './public-user.js';

export interface UserCredentials {
  user: PublicUser;
  passwordHash: string;
}

const toPublicUser = ({ id, username, createdAt }: User): PublicUser => ({
  id,
  username,
  createdAt,
});

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string } | undefined)?.code ===
    'SQLITE_CONSTRAINT_UNIQUE';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async findById(id: number): Promise<PublicUser | null> {
    const user = await this.users.findOneBy({ id });
    return user ? toPublicUser(user) : null;
  }

  async findCredentials(username: string): Promise<UserCredentials | null> {
    const user = await this.users.findOneBy({ username });
    return user
      ? { user: toPublicUser(user), passwordHash: user.passwordHash }
      : null;
  }

  async create(username: string, passwordHash: string): Promise<PublicUser> {
    try {
      return toPublicUser(
        await this.users.save(this.users.create({ username, passwordHash })),
      );
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Username already taken');
      throw error;
    }
  }

  async updatePasswordHash(id: number, passwordHash: string): Promise<void> {
    await this.users.update({ id }, { passwordHash });
  }
}
