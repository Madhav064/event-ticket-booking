import jwt from 'jsonwebtoken';
import type { User, UserRole } from '../../db/schema.js';

const ALGORITHM = 'HS256';
const TOKEN_LIFETIME = '12h';

/** Who is making a request, as proven by their token. */
export interface Identity {
  userId: string;
  role: UserRole;
}

/** Issues and checks the signed JWTs that identify a user on later requests. */
export class TokenService {
  constructor(private readonly secret: string) {}

  issue(user: Pick<User, 'id' | 'role'>): string {
    return jwt.sign({ role: user.role }, this.secret, {
      subject: user.id,
      expiresIn: TOKEN_LIFETIME,
      algorithm: ALGORITHM,
    });
  }

  /** Returns the identity inside a token, or undefined if it cannot be trusted. */
  verify(token: string): Identity | undefined {
    try {
      const { sub, role } = jwt.verify(token, this.secret, {
        algorithms: [ALGORITHM],
      }) as jwt.JwtPayload;
      return { userId: sub!, role };
    } catch {
      return undefined;
    }
  }
}
