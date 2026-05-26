import 'package:flutter/material.dart';

class CodePanel extends StatelessWidget {
  final String code;

  const CodePanel({super.key, required this.code});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // Header
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: const BoxDecoration(
            color: Color(0xFF1E1E2E),
            border: Border(
              bottom: BorderSide(color: Color(0xFF3D3D5C), width: 1),
            ),
          ),
          child: const Row(
            children: [
              Text('📝', style: TextStyle(fontSize: 18)),
              SizedBox(width: 8),
              Text(
                '代码',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
        // Code content
        Expanded(
          child: code.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.code_off,
                          size: 48, color: Colors.white.withAlpha(60)),
                      const SizedBox(height: 12),
                      Text(
                        '代码会在这里显示',
                        style: TextStyle(
                          color: Colors.white.withAlpha(100),
                          fontSize: 14,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '在聊天中告诉小创你想做什么吧 🚀',
                        style: TextStyle(
                          color: Colors.white.withAlpha(60),
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                )
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: SelectableText(
                      code,
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        fontSize: 13,
                        color: Color(0xFFE0E0E0),
                        height: 1.6,
                      ),
                    ),
                  ),
                ),
        ),
      ],
    );
  }
}
