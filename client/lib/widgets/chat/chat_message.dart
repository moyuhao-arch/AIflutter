import 'package:flutter/material.dart';
import '../../models/message.dart';

class ChatMessageWidget extends StatelessWidget {
  final ChatMessage message;

  const ChatMessageWidget({super.key, required this.message});

  @override
  Widget build(BuildContext context) {
    final isUser = message.isUser;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment:
            isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
        children: [
          if (!isUser)
            const CircleAvatar(
              radius: 16,
              backgroundColor: Color(0xFF7C4DFF),
              child: Text('🤖', style: TextStyle(fontSize: 14)),
            ),
          if (!isUser) const SizedBox(width: 8),
          Flexible(
            child: Container(
              constraints: BoxConstraints(
                maxWidth: MediaQuery.of(context).size.width * 0.35,
              ),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: isUser
                    ? const Color(0xFF7C4DFF)
                    : const Color(0xFF2D2D3F),
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(16),
                  topRight: const Radius.circular(16),
                  bottomLeft: isUser
                      ? const Radius.circular(16)
                      : const Radius.circular(4),
                  bottomRight: isUser
                      ? const Radius.circular(4)
                      : const Radius.circular(16),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isUser ? '🧑 你' : '🤖 小创',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      color: isUser
                          ? Colors.white70
                          : const Color(0xFFB388FF),
                    ),
                  ),
                  const SizedBox(height: 4),
                  _buildContent(),
                ],
              ),
            ),
          ),
          if (isUser) const SizedBox(width: 8),
          if (isUser)
            const CircleAvatar(
              radius: 16,
              backgroundColor: Color(0xFF448AFF),
              child: Text('🧑', style: TextStyle(fontSize: 14)),
            ),
        ],
      ),
    );
  }

  Widget _buildContent() {
    if (message.isUser) {
      return SelectableText(
        message.content,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 14,
          height: 1.5,
        ),
      );
    }
    return _buildMarkdown(message.content);
  }

  Widget _buildMarkdown(String text) {
    if (text.isEmpty) {
      return const SizedBox(
        width: 20,
        height: 20,
        child: CircularProgressIndicator(
          strokeWidth: 2,
          valueColor: AlwaysStoppedAnimation<Color>(Color(0xFFB388FF)),
        ),
      );
    }

    // Extract code blocks for special rendering
    final codeBlockRegex = RegExp(r'```html\s*([\s\S]*?)```', multiLine: true);
    final hasCodeBlock = codeBlockRegex.hasMatch(text);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SelectableText(
          text.replaceAll(codeBlockRegex, '').trim(),
          style: const TextStyle(
            color: Colors.white,
            fontSize: 14,
            height: 1.6,
          ),
        ),
        if (hasCodeBlock) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: const Color(0xFF1E1E2E),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.code, size: 14, color: Color(0xFFB388FF)),
                SizedBox(width: 4),
                Text(
                  '📝 代码已生成，在右侧面板查看 →',
                  style: TextStyle(
                    color: Color(0xFFB388FF),
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}
