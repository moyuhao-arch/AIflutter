import 'package:flutter/material.dart';

class FileTreePanel extends StatelessWidget {
  final List<dynamic> fileTree;
  final String? selectedPath;
  final String currentCode;
  final Function(String path) onFileTap;

  const FileTreePanel({
    super.key,
    required this.fileTree,
    required this.selectedPath,
    required this.currentCode,
    required this.onFileTap,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: const BoxDecoration(
            color: Color(0xFF1E1E2E),
            border:
                Border(bottom: BorderSide(color: Color(0xFF3D3D5C), width: 1)),
          ),
          child: const Row(
            children: [
              Text('📁', style: TextStyle(fontSize: 18)),
              SizedBox(width: 8),
              Text('项目文件',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w600)),
            ],
          ),
        ),
        Expanded(
          child: fileTree.isEmpty
              ? _buildEmptyCode()
              : Row(
                  children: [
                    // File tree sidebar
                    SizedBox(
                      width: 140,
                      child: Container(
                        color: const Color(0xFF16162A),
                        child: ListView(
                          padding: const EdgeInsets.all(4),
                          children: _buildTreeNodes(fileTree, 0),
                        ),
                      ),
                    ),
                    // Code viewer
                    Expanded(child: _buildCodeView()),
                  ],
                ),
        ),
      ],
    );
  }

  Widget _buildEmptyCode() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.code_off, size: 48, color: Colors.white.withAlpha(60)),
          const SizedBox(height: 12),
          Text('代码会在这里显示',
              style: TextStyle(color: Colors.white.withAlpha(100), fontSize: 14)),
          const SizedBox(height: 4),
          Text('等AI创建项目后，文件树和代码会出现在这里 🚀',
              style: TextStyle(color: Colors.white.withAlpha(60), fontSize: 12)),
        ],
      ),
    );
  }

  Widget _buildCodeView() {
    if (currentCode.isEmpty) {
      return Center(
        child: Text('点击左侧文件查看代码',
            style: TextStyle(color: Colors.white.withAlpha(100), fontSize: 13)),
      );
    }
    return Container(
      color: const Color(0xFF1E1E2E),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(12),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: SelectableText(
            currentCode,
            style: const TextStyle(
              fontFamily: 'monospace',
              fontSize: 12,
              color: Color(0xFFE0E0E0),
              height: 1.6,
            ),
          ),
        ),
      ),
    );
  }

  List<Widget> _buildTreeNodes(List<dynamic> nodes, int depth) {
    final widgets = <Widget>[];
    for (final node in nodes) {
      if (node is! Map) continue;
      final name = node['name'] as String? ?? '';
      final type = node['type'] as String? ?? 'file';
      final path = node['path'] as String? ?? '';

      if (type == 'directory') {
        widgets.add(Padding(
          padding: EdgeInsets.only(left: depth * 12.0, top: 2, bottom: 2),
          child: Text('📁 $name',
              style: TextStyle(
                  color: Colors.white.withAlpha(180),
                  fontSize: 12,
                  fontWeight: FontWeight.w500)),
        ));
        final children = node['children'] as List<dynamic>? ?? [];
        if (children.isNotEmpty) {
          widgets.addAll(_buildTreeNodes(children, depth + 1));
        }
      } else {
        final isSelected = path == selectedPath;
        widgets.add(
          InkWell(
            onTap: () => onFileTap(path),
            child: Container(
              padding: EdgeInsets.only(left: depth * 12.0 + 4, top: 3, bottom: 3, right: 4),
              color: isSelected
                  ? const Color(0xFF7C4DFF).withAlpha(60)
                  : null,
              child: Text(
                _fileIcon(name) + ' $name',
                style: TextStyle(
                  color: isSelected ? const Color(0xFFB388FF) : Colors.white70,
                  fontSize: 12,
                ),
              ),
            ),
          ),
        );
      }
    }
    return widgets;
  }

  String _fileIcon(String name) {
    if (name.endsWith('.dart')) return '🎯';
    if (name.endsWith('.html')) return '🌐';
    if (name.endsWith('.yaml')) return '⚙';
    if (name.endsWith('.json')) return '📋';
    if (name.endsWith('.md')) return '📝';
    if (name.endsWith('.js')) return '💛';
    if (name.endsWith('.css')) return '🎨';
    return '📄';
  }
}
