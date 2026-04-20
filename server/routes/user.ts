import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, userSettingsTable } from "../db";
import { z } from "zod";

const router = Router();

function requireAuth(req: any, res: any, next: any) {
  const userId = req.auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  req.userId = userId;
  next();
}

router.get("/user/settings", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  let [settings] = await db.select().from(userSettingsTable).where(eq(userSettingsTable.userId, userId));
  if (!settings) {
    [settings] = await db.insert(userSettingsTable).values({ userId, preferredEngine: "gpt-4o", searchModeDefault: false }).returning();
  }
  res.json(settings);
});

router.put("/user/settings", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const parsed = z.object({
    preferredEngine: z.string().optional(),
    searchModeDefault: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  let [settings] = await db.select().from(userSettingsTable).where(eq(userSettingsTable.userId, userId));
  if (!settings) {
    [settings] = await db.insert(userSettingsTable).values({ userId, preferredEngine: "gpt-4o", searchModeDefault: false, ...parsed.data }).returning();
  } else {
    [settings] = await db.update(userSettingsTable).set(parsed.data).where(eq(userSettingsTable.userId, userId)).returning();
  }
  res.json(settings);
});

export default router;
