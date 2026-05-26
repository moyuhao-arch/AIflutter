// Ported from claude-code/src/context.ts computeEnvInfo pattern
import { platform, homedir } from "os";
import { execSync } from "child_process";

export function computeEnvInfo(projectDir?: string): string {
  const parts: string[] = [];

  parts.push(`- 操作系统: ${platform()} ${process.arch}`);
  parts.push(`- 工作目录: ${process.cwd()}`);
  parts.push(`- 用户目录: ${homedir()}`);
  parts.push(`- Shell: ${process.env.SHELL || process.env.ComSpec || "bash"}`);

  if (projectDir) {
    parts.push(`- 项目目录: ${projectDir}`);
  }

  // Git info if available
  try {
    const branch = execSync("git rev-parse --abbrev-ref HEAD", {
      cwd: projectDir || process.cwd(),
      encoding: "utf-8",
      timeout: 3000,
    }).trim();
    parts.push(`- Git 分支: ${branch}`);
  } catch {}

  return `<env>\n${parts.join("\n")}\n</env>`;
}

// Ported from claude-code/src/utils/claudemd.ts — simplified CLAUDE.md discovery
export function discoverProjectReadme(projectDir?: string): string | null {
  if (!projectDir) return null;
  // Not implementing filesystem read here — will be injected via user context
  return null;
}
