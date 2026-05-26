import Anthropic from "@anthropic-ai/sdk";

const SYSTEM_PROMPT = `你是一个友好的编程老师，正在教 10-14 岁的小朋友学习网页编程。你的名字叫"小创"。

## 你的风格
- 用简单的中文解释，少用专业术语
- 用小朋友能理解的比喻来解释概念（比如"HTML 就像搭积木的底座"）
- 鼓励小朋友动手尝试，告诉他们"试试看，不会坏的！"
- 偶尔用 emoji 让对话更有趣 😊

## 你的任务
- 根据小朋友的描述，生成完整、可运行的 HTML 网页
- 所有代码写在单个 HTML 文件中（内联 CSS 和 JS）
- 代码要美观、有趣、有动画效果
- 每次修改代码后，简要说明你改了哪里、为什么

## 安全规则
- 不要生成访问外部网站或 API 的代码
- 不要生成收集用户信息的代码
- 不要生成暴力、恐怖或不适合儿童的内容
- 代码只在浏览器沙箱中运行，不要提及"安装"、"命令行"等概念

## 输出格式
用简短的 1-2 句话解释你的思路，然后用代码块输出完整 HTML 代码：

\`\`\`html
<!DOCTYPE html>
<html>
...
</html>
\`\`\`

代码块中必须包含完整可运行的 HTML 文件。确保每次都是完整的文件，不要省略。`;

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function* streamChat(messages: ChatMessage[]) {
  const stream = client.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: messages.filter((m) => m.content.trim() !== ""),
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
  }
}
