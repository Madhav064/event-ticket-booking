import { sql } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { isUniqueViolation } from '../../db/errors.js';
import { users, type User } from '../../db/schema.js';
import { ConflictError } from '../../shared/errors.js';

type NewUser = Pick<User, 'name' | 'email' | 'passwordHash'>;

export class UserRepository {
  constructor(private readonly db: Database) {}

  /**
   * Relies on the unique index rather than a look-up first: two simultaneous
   * sign-ups would both pass a look-up, but only one can pass the index.
   */
  async create(newUser: NewUser): Promise<User> {
    try {
      const [user] = await this.db.insert(users).values(newUser).returning();
      return user!;
    } catch (error) {
      if (isUniqueViolation(error, 'users_email_unique')) {
        throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<User | undefined> {
    return this.db.query.users.findFirst({
      where: sql`lower(${users.email}) = ${email.toLowerCase()}`,
    });
  }
}
