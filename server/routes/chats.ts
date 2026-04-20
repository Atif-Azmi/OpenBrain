import { Router } from "express";
import { eq, desc, sql, and, count } from "drizzle-orm";
import { db, chatsTable, messagesTable, userSettingsTable } from "../db";
import { callOpenRouter, type Engine } from "../lib/openrouter";
import { z } from "zod";

const router = Router();

function requireAuth(req: any, res: any, next: any) {
  const userId = req.auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
}

router.get("/chats", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const chats = await db
    .select({
      id: chatsTable.id,
      userId: chatsTable.userId,
      title: chatsTable.title,
      engine: chatsTable.engine,
      searchMode: chatsTable.searchMode,
      createdAt: chatsTable.createdAt,
      updatedAt: chatsTable.updatedAt,
      messageCount: sql<number>`cast(count(${messagesTable.id}) as int)`,
    })
    .from(chatsTable)
    .leftJoin(messagesTable, eq(messagesTable.chatId, chatsTable.id))
    .where(eq(chatsTable.userId, userId))
    .groupBy(chatsTable.id)
    .orderBy(desc(chatsTable.updatedAt));
  res.json(chats);
});

router.post("/chats", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const parsed = z.object({
    engine: z.string().optional(),
    title: z.string().optional(),
    searchMode: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { engine, title, searchMode } = parsed.data;
  const [chat] = await db.insert(chatsTable).values({
    userId, title: title || "New Chat", engine: engine || "gpt-4o", searchMode: searchMode ?? false,
  }).returning();
  res.status(201).json({ ...chat, messageCount: 0 });
});

router.get("/chats/stats", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const [totalChatsResult] = await db.select({ count: count() }).from(chatsTable).where(eq(chatsTable.userId, userId));
  const allChats = await db
    .select({ id: chatsTable.id, engine: chatsTable.engine, updatedAt: chatsTable.updatedAt, messageCount: sql<number>`cast(count(${messagesTable.id}) as int)` })
    .from(chatsTable).leftJoin(messagesTable, eq(messagesTable.chatId, chatsTable.id))
    .where(eq(chatsTable.userId, userId)).groupBy(chatsTable.id);

  const totalMessages = allChats.reduce((sum, c) => sum + (c.messageCount || 0), 0);
  const engineBreakdown: Record<string, number> = {};
  for (const chat of allChats) { engineBreakdown[chat.engine] = (engineBreakdown[chat.engine] || 0) + 1; }
  const recentActivity = allChats.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5);
  res.json({ totalChats: totalChatsResult.count, totalMessages, engineBreakdown, recentActivity });
});

router.get("/chats/:id", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [chat] = await db
    .select({ id: chatsTable.id, userId: chatsTable.userId, title: chatsTable.title, engine: chatsTable.engine, searchMode: chatsTable.searchMode, createdAt: chatsTable.createdAt, updatedAt: chatsTable.updatedAt, messageCount: sql<number>`cast(count(${messagesTable.id}) as int)` })
    .from(chatsTable).leftJoin(messagesTable, eq(messagesTable.chatId, chatsTable.id))
    .where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId))).groupBy(chatsTable.id);
  if (!chat) { res.status(404).json({ error: "Chat not found" }); return; }
  res.json(chat);
});

router.delete("/chats/:id", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [deleted] = await db.delete(chatsTable).where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId))).returning();
  if (!deleted) { res.status(404).json({ error: "Chat not found" }); return; }
  res.sendStatus(204);
});

router.get("/chats/:id/messages", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [chat] = await db.select().from(chatsTable).where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId)));
  if (!chat) { res.status(404).json({ error: "Chat not found" }); return; }
  const messages = await db.select().from(messagesTable).where(eq(messagesTable.chatId, id)).orderBy(messagesTable.createdAt);
  res.json(messages);
});

router.post("/chats/:id/messages", requireAuth, async (req: any, res): Promise<void> => {
  const userId = req.userId;
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = z.object({
    content: z.string().min(1),
    engine: z.string(),
    searchMode: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [chat] = await db.select().from(chatsTable).where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId)));
  if (!chat) { res.status(404).json({ error: "Chat not found" }); return; }

  const { content, engine, searchMode } = parsed.data;

  await db.insert(messagesTable).values({ chatId: chat.id, role: "user", content, engine: null });

  if (chat.title === "New Chat" && content.length > 0) {
    await db.update(chatsTable).set({ title: content.slice(0, 60) + (content.length > 60 ? "..." : ""), updatedAt: new Date() }).where(eq(chatsTable.id, id));
  } else {
    await db.update(chatsTable).set({ updatedAt: new Date() }).where(eq(chatsTable.id, id));
  }

  const history = await db.select().from(messagesTable).where(eq(messagesTable.chatId, id)).orderBy(messagesTable.createdAt);
  const [userSettings] = await db.select().from(userSettingsTable).where(eq(userSettingsTable.userId, userId));

  const messages = history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  let aiContent: string;
  try {
    aiContent = await callOpenRouter(messages, engine as Engine, searchMode ?? false, userSettings?.openrouterApiKey);
  } catch (err) {
    console.error("OpenRouter error:", err);
    aiContent = "Sorry, there was an error connecting to the AI engine. Please try again.";
  }

  const [assistantMsg] = await db.insert(messagesTable).values({ chatId: chat.id, role: "assistant", content: aiContent, engine }).returning();
  res.status(201).json(assistantMsg);
});

export default router;
