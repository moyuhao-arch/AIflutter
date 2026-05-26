import 'dart:html' as html;
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

class PreviewPanel extends StatefulWidget {
  final String htmlContent;
  final String? previewUrl;

  const PreviewPanel({
    super.key,
    required this.htmlContent,
    this.previewUrl,
  });

  @override
  State<PreviewPanel> createState() => _PreviewPanelState();
}

class _PreviewPanelState extends State<PreviewPanel> {
  html.IFrameElement? _iframe;
  final _key = GlobalKey();
  String? _lastUrl;

  @override
  void initState() {
    super.initState();
    if (kIsWeb) {
      _iframe = html.IFrameElement()
        ..style.border = 'none'
        ..style.width = '100%'
        ..style.height = '100%';
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _syncIframe();
        _loadUrl();
      });
    }
  }

  void _syncIframe() {
    if (_iframe == null) return;
    final ctx = _key.currentContext;
    if (ctx == null) return;
    final box = ctx.findRenderObject() as RenderBox?;
    if (box == null) return;
    final offset = box.localToGlobal(Offset.zero);

    _iframe!.style.position = 'absolute';
    _iframe!.style.left = '${offset.dx}px';
    _iframe!.style.top = '${offset.dy}px';
    _iframe!.style.width = '${box.size.width}px';
    _iframe!.style.height = '${box.size.height}px';
    _iframe!.style.zIndex = '1';

    if (_iframe!.parent == null) {
      html.document.body?.children.add(_iframe!);
    }
  }

  void _loadUrl() {
    if (_iframe == null) return;
    final url = widget.previewUrl;
    if (url != null && url.isNotEmpty && url != _lastUrl) {
      _lastUrl = url;
      _iframe!.src = url;
    } else if (widget.htmlContent.isNotEmpty) {
      _iframe!.srcdoc = widget.htmlContent;
    } else {
      _iframe!.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>'
          '*{margin:0;padding:0}'
          'body{display:flex;align-items:center;justify-content:center;min-height:100vh;'
          'font-family:system-ui,sans-serif;background:#1a1a2e;color:#fff;text-align:center}'
          '.e{font-size:64px;margin-bottom:16px}'
          'h1{font-size:22px;margin-bottom:8px}p{opacity:.6}'
          '</style></head><body><div><div class="e">👀</div>'
          '<h1>预览区域</h1><p>创建项目后自动显示</p></div></body></html>';
    }
  }

  @override
  void didUpdateWidget(PreviewPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.previewUrl != oldWidget.previewUrl ||
        widget.htmlContent != oldWidget.htmlContent) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _loadUrl());
    }
  }

  @override
  void dispose() {
    _iframe?.remove();
    _iframe = null;
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    WidgetsBinding.instance.addPostFrameCallback((_) => _syncIframe());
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
              InkWell(
                onTap: () { _lastUrl = null; _loadUrl(); },
                borderRadius: BorderRadius.circular(8),
                child: const Padding(padding: EdgeInsets.all(6), child: Icon(Icons.refresh, color: Colors.white70, size: 18)),
              ),
            ],
          ),
        ),
        Expanded(key: _key, child: const SizedBox.expand()),
      ],
    );
  }
}
