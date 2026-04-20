import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import chatsRouter from "./routes/chats";
import userRouter from "./routes/user";

const app = express();

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(clerkMiddleware());

app.use("/api", chatsRouter);
app.use("/api", userRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default app;
