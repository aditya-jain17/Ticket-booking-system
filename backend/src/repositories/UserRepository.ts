import { UserModel, type Role } from "../models/User";

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UserRecord extends NewUser {
  id: string;
}

/** All database access for users. Returns plain objects with `id`, never Mongoose documents. */
export class UserRepository {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ email }).lean();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      role: doc.role as Role,
    };
  }

  async create(data: NewUser): Promise<UserRecord> {
    const doc = await UserModel.create(data);
    return { id: doc._id.toString(), ...data };
  }
}