import 'dart:html' as html;
import 'dart:ui_web' as ui_web;
import 'package:flutter/material.dart';

class PreviewPanel extends StatefulWidget {
  final String htmlContent;

  const PreviewPanel({super.key, required this.htmlContent});

  @override
  State<PreviewPanel> createState() => _PreviewPanelState();
}

class _PreviewPanelState extends State<PreviewPanel> {
  html.IFrameElement? _iframe;
  String _viewType = '';
  String _lastHtml = '';

  @override
  void initState() {
    super.initState();
    _viewType = 'preview-${identityHashCode(this)}';
    _iframe = html.IFrameElement()
      ..style.border = 'none'
      ..style.width = '100%'
      ..style.height = '100%'
      ..sandbox!.add('allow-scripts');

    ui_web.platformViewRegistry.registerViewFactory(_viewType, (int viewId) {
      _loadHtml(widget.htmlContent);
      return _iframe!;
    });
  }

  void _loadHtml(String html) {
    if (_iframe == null) return;
    _iframe!.srcdoc = html.isEmpty ? _placeholderHtml() : html;
    _lastHtml = html;
  }

  String _placeholderHtml() => '''
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      font-family: system-ui, -apple-system, sans-serif;
    }
    .container { text-align: center; color: white; padding: 40px; }
    .emoji { font-size: 64px; margin-bottom: 16px; animation: bounce 2s infinite; }
    @keyframes bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-20px); }
    }
    h1 { font-size: 24px; margin-bottom: 8px; }
    p { opacity: 0.8; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="emoji">👀</div>
    <h1>预览区域</h1>
    <p>你的作品会在这里展示</p>
  </div>
</body>
</html>
''';

  @override
  void didUpdateWidget(PreviewPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.htmlContent != _lastHtml && widget.htmlContent.isNotEmpty) {
      _loadHtml(widget.htmlContent);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: const BoxDecoration(
            color: Color(0xFF1E1E2E),
            border: Border(bottom: BorderSide(color: Color(0xFF3D3D5C), width: 1)),
          ),
          child: Row(
            children: [
              const Text('👁', style: TextStyle(fontSize: 18)),
              const SizedBox(width: 8),
              const Text('预览', style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600)),
              const Spacer(),
              _iconButton(Icons.refresh, '刷新', () => _loadHtml(widget.htmlContent)),
            ],
          ),
        ),
        Expanded(child: HtmlElementView(viewType: _viewType)),
      ],
    );
  }

  Widget _iconButton(IconData icon, String tooltip, VoidCallback onTap) {
    return Tooltip(
      message: tooltip,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.all(6),
          child: Icon(icon, color: Colors.white70, size: 18),
        ),
      ),
    );
  }
}
