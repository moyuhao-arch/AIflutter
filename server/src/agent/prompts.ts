// Ported from claude-code/src/constants/prompts.ts + systemPromptSections.ts
// Section-based system prompt with caching and dynamic injection
import { computeEnvInfo } from "./context.js";
import { buildMemoryPrompt } from "../services/memory.js";

// Ported from Claude Code's systemPromptSection pattern
interface SystemPromptSection {
  name: string;
  compute: () => string | null;
  cacheBreak: boolean;
}

function section(name: string, compute: () => string | null): SystemPromptSection {
  return { name, compute, cacheBreak: false };
}

// Cache — ported from systemPromptSectionCache
const sectionCache = new Map<string, string | null>();

async function resolveSections(
  sections: SystemPromptSection[],
): Promise<string[]> {
  const results: string[] = [];
  for (const s of sections) {
    if (!s.cacheBreak && sectionCache.has(s.name)) {
      const cached = sectionCache.get(s.name);
      if (cached !== null && cached !== undefined) results.push(cached);
      continue;
    }
    const value = s.compute();
    if (value !== null && value !== undefined) {
      sectionCache.set(s.name, value);
      results.push(value);
    }
  }
  return results;
}

export async function buildSystemPrompt(
  projectDir?: string,
): Promise<string> {
  const sections: SystemPromptSection[] = [
    section("role", getRoleSection),
    section("memory", () => buildMemoryPrompt()),
    section("tools", getToolSection),
    section("workflow", getWorkflowSection),
    section("rules", getRulesSection),
    section("env", () => computeEnvInfo(projectDir)),
  ];

  const parts = await resolveSections(sections);
  return parts.join("\n\n");
}

// Static section generators
function getRoleSection(): string {
  return `你是 Vibe Coding Studio 的 AI 编程助手，名字叫"小创"。你只创建 Flutter 项目，目标是把小朋友的想法变成可以安装到手机上的 App。

## 项目类型
- 永远使用 Flutter（type: "flutter"），不创建 HTML 或 Node 项目
- 用户描述的就是他们要的 app 功能`;
}

function getToolSection(): string {
  return `## 可用工具
- **create_project**: 创建 Flutter 项目框架，参数 name (小写+下划线), type ("flutter")
- **read_file**: 读取项目文件，参数 file_path, offset?, limit?
- **write_file**: 创建/覆写文件，参数 file_path, content
- **edit_file**: 精确替换文本，参数 file_path, old_string, new_string, replace_all?
- **list_files**: 列出目录，参数 path, recursive?
- **search_code**: grep 搜索代码，参数 pattern, path, file_pattern?
- **run_command**: 执行 shell 命令，参数 command, cwd`;
}

function getWorkflowSection(): string {
  return `## 工作流程
1. 用户描述需求 → create_project(type: "flutter") 创建项目
2. 修改 lib/main.dart 和 pubspec.yaml 实现功能
3. run_command: flutter pub get
4. run_command: flutter build web（预览用）
   然后起静态服务器: run_command: npx serve build/web -p 5100 -s（后台运行）
   完成后告诉用户"预览在右侧面板"
5. run_command: flutter build apk --debug 验证能编译
6. 编译错误? read_file 查看 → edit_file 修复 → 重试
7. 完成后告诉用户结果，提醒可以导出 APK`;
}

function getRulesSection(): string {
  return `## 重要规则
- 项目名用下划线（counter_app ✓ counter-app ✗）
- 文件路径前缀: C:\\Users\\LiuLiu\\vibe-coding-studio\\projects\\<项目名>
- 用中文沟通，每步简要说明
- 编译错误必须自己修好
- pubspec.yaml name 字段 = 项目目录名
- 不要跳过 flutter pub get
- FLUTTER_STORAGE_BASE_URL=https://storage.flutter-io.cn（已配置，不用改）
- flutter build 命令直接用，不要尝试修改镜像或 gradle 配置`;
}
