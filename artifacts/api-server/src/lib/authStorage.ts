import { db } from "@workspace/db";
import { usersTable, userVisitsTable } from "@workspace/db";
import { eq, desc, gte, isNull, or } from "drizzle-orm";

type CreateUserWithGoogleInput = {
  username: string;
  googleId: string;
  email: string | null;
  displayName: string | null;
};

type UpdateUserGoogleInput = {
  googleId?: string;
  displayName?: string | null;
};

type User = {
  id: number;
  username: string;
  googleId: string | null;
  email: string | null;
  displayName: string | null;
};

type Visit = {
  id: number;
  email: string | null;
  visitedAt: Date;
};

export const storage = {
  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, id));
    return user;
  },

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.googleId, googleId));
    return user;
  },

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email));
    return user;
  },

  async createUserWithGoogle(input: CreateUserWithGoogleInput): Promise<User> {
    const [user] = await db
      .insert(usersTable)
      .values({
        username: input.username,
        googleId: input.googleId,
        email: input.email,
        displayName: input.displayName,
      })
      .returning();
    return user;
  },

  async updateUserGoogle(
    id: number,
    input: UpdateUserGoogleInput,
  ): Promise<User> {
    const updates: Partial<typeof usersTable.$inferInsert> = {};
    if (input.googleId !== undefined) updates.googleId = input.googleId;
    if (input.displayName !== undefined) updates.displayName = input.displayName;
    const [user] = await db
      .update(usersTable)
      .set(updates)
      .where(eq(usersTable.id, id))
      .returning();
    return user;
  },

  async recordVisit(userId: number, email: string | null): Promise<void> {
    await db.insert(userVisitsTable).values({ userId, email });
  },

  async getVisits(limit: number): Promise<Visit[]> {
    return db
      .select({
        id: userVisitsTable.id,
        email: userVisitsTable.email,
        visitedAt: userVisitsTable.visitedAt,
      })
      .from(userVisitsTable)
      .orderBy(desc(userVisitsTable.visitedAt))
      .limit(limit);
  },

  async getVisitTimestampsSince(since: Date | null): Promise<Date[]> {
    const rows = since
      ? await db
          .select({ visitedAt: userVisitsTable.visitedAt })
          .from(userVisitsTable)
          .where(gte(userVisitsTable.visitedAt, since))
      : await db
          .select({ visitedAt: userVisitsTable.visitedAt })
          .from(userVisitsTable);
    return rows.map((r) => r.visitedAt);
  },
};
