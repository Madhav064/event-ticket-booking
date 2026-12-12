import bcrypt from 'bcryptjs';
import type { User } from '../../db/schema.js';
import { UnauthorizedError } from '../../shared/errors.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import type { TokenService } from './token.service.js';
import type { UserRepository } from './user.repository.js';

const BCRYPT_ROUNDS = 10;

/** A well-formed hash that belongs to nobody, compared when an email is unknown. */
const NOBODYS_HASH = `$2b$${BCRYPT_ROUNDS}$${'.'.repeat(53)}`;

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

  async login({ email, password }: LoginInput): Promise<Session> {
    const user = await this.users.findByEmail(email);
    // Always compare, and answer both cases alike. Otherwise the reply, or how long
    // it takes, would reveal who has an account.
    const isMatch = await bcrypt.compare(password, user?.passwordHash ?? NOBODYS_HASH);
    if (!user || !isMatch) {
      throw new UnauthorizedError('INVALID_CREDENTIALS', 'Email or password is incorrect');
    }
    return this.startSession(user);
  }

  private startSession({ id, name, email, role }: User): Session {
    return { user: { id, name, email, role }, token: this.tokens.issue({ id, role }) };
  }
}
