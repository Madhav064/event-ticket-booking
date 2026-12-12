import jwt from 'jsonwebtoken';
import type { User } from '../../db/schema.js';

const TOKEN_LIFETIME = '12h';

/** Issues the signed JWTs that identify a user on later requests. */
export class TokenService {
  constructor(private readonly secret: string) {}

  issue(user: Pick<User, 'id' | 'role'>): string {
    return jwt.sign({ role: user.role }, this.secret, {
      subject: user.id,
      expiresIn: TOKEN_LIFETIME,
      algorithm: 'HS256',
    });
  }
}
