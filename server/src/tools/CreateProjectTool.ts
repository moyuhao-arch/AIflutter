import { mkdir, writeFile } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { defineTool } from "./index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECTS_DIR = join(__dirname, "../../../projects");

export const CreateProjectTool = defineTool({
  name: "create_project",
  description:
    "创建一个新的 Flutter 项目。会在 projects/ 目录下创建项目文件夹。",
  isReadOnly: () => false,
  isConcurrencySafe: () => false,
  maxResultSizeChars: 10_000,
  inputSchema: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "项目名称（英文，小写，用-分隔）",
      },
      type: {
        type: "string",
        description: '项目类型: "flutter" | "html" | "node"',
        enum: ["flutter", "html", "node"],
      },
      description: {
        type: "string",
        description: "项目简介",
      },
    },
    required: ["name", "type"],
  },
  async call(args: Record<string, unknown>) {
    const name = args.name as string;
    const type = args.type as string;
    const desc = (args.description as string) || "";

    const projectDir = join(PROJECTS_DIR, name);

    try {
      await mkdir(projectDir, { recursive: true });

      switch (type) {
        case "flutter": {
          await createFlutterProject(projectDir, name, desc);
          break;
        }
        case "html": {
          await createHtmlProject(projectDir, name, desc);
          break;
        }
        case "node": {
          await createNodeProject(projectDir, name, desc);
          break;
        }
      }

      return {
        content: `项目已创建: ${name}\n类型: ${type}\n路径: ${projectDir}\n描述: ${desc}`,
      };
    } catch (err: any) {
      return {
        content: `创建项目失败: ${err.message}`,
        isError: true,
      };
    }
  },
});

async function createFlutterProject(
  dir: string,
  name: string,
  desc: string
) {
  const pubspec = `name: ${name}
description: ${desc}
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: ^3.10.0
  flutter: ">=3.38.0"

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0

flutter:
  uses-material-design: true
`;

  const mainDart = `import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '${name}',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
        useMaterial3: true,
      ),
      home: const MyHomePage(),
    );
  }
}

class MyHomePage extends StatefulWidget {
  const MyHomePage({super.key});

  @override
  State<MyHomePage> createState() => _MyHomePageState();
}

class _MyHomePageState extends State<MyHomePage> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('${name}'),
        backgroundColor: Theme.of(context).colorScheme.inversePrimary,
      ),
      body: const Center(
        child: Text(
          'Hello, World! 🎉',
          style: TextStyle(fontSize: 32),
        ),
      ),
    );
  }
}
`;

  await mkdir(join(dir, "lib"), { recursive: true });
  await writeFile(join(dir, "pubspec.yaml"), pubspec, "utf-8");
  await writeFile(join(dir, "lib", "main.dart"), mainDart, "utf-8");
  await writeFile(join(dir, "README.md"), `# ${name}\n\n${desc}\n`, "utf-8");
}

async function createHtmlProject(
  dir: string,
  name: string,
  desc: string
) {
  const html = `<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea, #764ba2);
      font-family: system-ui, sans-serif;
      color: white;
    }
    h1 { font-size: 48px; }
  </style>
</head>
<body>
  <h1>Hello, World! 🎉</h1>
</body>
</html>`;

  await writeFile(join(dir, "index.html"), html, "utf-8");
  await writeFile(
    join(dir, "README.md"),
    `# ${name}\n\n${desc}\n\n用浏览器打开 index.html 查看效果。\n`,
    "utf-8"
  );
}

async function createNodeProject(
  dir: string,
  name: string,
  desc: string
) {
  const pkg = JSON.stringify(
    {
      name,
      version: "1.0.0",
      description: desc,
      type: "module",
      scripts: { start: "node index.js" },
    },
    null,
    2
  );

  const js = `console.log('Hello, World! 🎉');
console.log('Welcome to ${name}');
`;

  await writeFile(join(dir, "package.json"), pkg, "utf-8");
  await writeFile(join(dir, "index.js"), js, "utf-8");
  await writeFile(join(dir, "README.md"), `# ${name}\n\n${desc}\n\n运行: node index.js\n`, "utf-8");
}
