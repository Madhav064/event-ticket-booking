import bcrypt from 'bcryptjs';
import type { User } from '../../db/schema.js';
import type { RegisterInput } from './auth.schemas.js';
import type { TokenService } from './token.service.js';
import type { UserRepository } from './user.repository.js';

const BCRYPT_ROUNDS = 10;

export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

export interface Session {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  async register({ name, email, password }: RegisterInput): Promise<Session> {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await this.users.create({ name, email, passwordHash });
    return this.startSession(user);
  }

  private startSession({ id, name, email, role }: User): Session {
    return { user: { id, name, email, role }, token: this.tokens.issue({ id, role }) };
  }
}
