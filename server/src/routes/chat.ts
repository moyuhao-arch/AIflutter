import { Router, Request, Response } from "express";
import { streamChat, ChatMessage } from "../services/anthropic.js";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  const { messages } = req.body as { messages: ChatMessage[] };

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "需要提供 messages 数组" });
    return;
  }

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    for await (const chunk of streamChat(messages)) {
      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err: any) {
    console.error("Chat error:", err);
    res.write(
      `data: ${JSON.stringify({ error: err.message || "出错了，请再试一次" })}\n\n`
    );
    res.end();
  }
});

export default router;
