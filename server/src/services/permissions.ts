// Ported from claude-code/src/utils/permissions/ — tool permission rules

export type PermissionBehavior = "allow" | "deny" | "ask";

export interface PermissionRule {
  toolName: string;
  behavior: PermissionBehavior;
  pathPattern?: string; // Wildcard pattern for file paths
}

export interface PermissionResult {
  behavior: PermissionBehavior;
  reason?: string;
}

const defaultRules: PermissionRule[] = [
  // Always allow read-only tools
  { toolName: "read_file", behavior: "allow" },
  { toolName: "list_files", behavior: "allow" },
  { toolName: "search_code", behavior: "allow" },
  // Write tools — restrict to projects directory
  { toolName: "write_file", behavior: "allow" },
  { toolName: "edit_file", behavior: "allow" },
  { toolName: "create_project", behavior: "allow" },
  // Command execution — allow flutter commands
  { toolName: "run_command", behavior: "allow" },
];

export function checkToolPermission(
  toolName: string,
  filePath?: string,
): PermissionResult {
  const rule = defaultRules.find(
    (r) => r.toolName === toolName,
  );

  if (!rule) {
    return { behavior: "ask", reason: `未知工具: ${toolName}` };
  }

  // Check path restrictions
  if (rule.behavior === "allow" && rule.pathPattern && filePath) {
    const pattern = rule.pathPattern.replace("*", ".*");
    if (!new RegExp(pattern).test(filePath)) {
      return {
        behavior: "deny",
        reason: `路径 ${filePath} 不在允许范围内 (${rule.pathPattern})`,
      };
    }
  }

  return { behavior: rule.behavior };
}
