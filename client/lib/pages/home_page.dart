import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../store/app_state.dart';
import '../widgets/chat/chat_panel.dart';
import 'package:flutter/foundation.dart';
import '../widgets/editor/file_tree_panel.dart';
import '../widgets/preview/preview_panel.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  double _chatWidth = 0.35;
  double _codeWidth = 0.30;
  String? _selectedFilePath;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF1A1A2E),
      body: Column(
        children: [
          _buildHeader(),
          Expanded(
            child: LayoutBuilder(builder: _buildLayout),
          ),
        ],
      ),
    );
  }

  Widget _buildLayout(BuildContext context, BoxConstraints constraints) {
    final totalWidth = constraints.maxWidth;
    final isMobile = totalWidth < 768;

    if (isMobile) return const _MobileLayout();

    final chatW = totalWidth * _chatWidth;
    final codeW = totalWidth * _codeWidth;
    return Row(
      children: [
        SizedBox(width: chatW, child: _buildChatPanel()),
        _buildDivider(
          onDrag: (dx) {
            setState(() {
              _chatWidth = (chatW + dx) / totalWidth;
              _chatWidth = _chatWidth.clamp(0.2, 0.5);
            });
          },
        ),
        SizedBox(width: codeW, child: _buildCodePanel()),
        _buildDivider(
          onDrag: (dx) {
            setState(() {
              _codeWidth = (codeW + dx) / totalWidth;
              _codeWidth = _codeWidth.clamp(0.15, 0.45);
            });
          },
        ),
        Expanded(child: _buildPreviewPanel()),
      ],
    );
  }

  Widget _buildHeader() {
    return Consumer<AppState>(
      builder: (context, state, _) {
        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          decoration: const BoxDecoration(
            color: Color(0xFF1E1E2E),
            border: Border(
                bottom: BorderSide(color: Color(0xFF3D3D5C), width: 1)),
          ),
          child: Row(
            children: [
              const Text('🎨 Vibe Coding Studio',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.bold)),
              const SizedBox(width: 16),
              // Project selector dropdown
              if (state.projects.isNotEmpty)
                _buildProjectSelector(state),
              const Spacer(),
              if (state.currentProjectId != null) ...[
                Text('📁 ${state.currentProjectId}',
                    style: TextStyle(
                        color: Colors.white.withAlpha(150), fontSize: 12)),
                const SizedBox(width: 12),
              ],
              if (state.currentProjectId != null)
                _headerButton(
                  state.isBuilding ? '⏳ 构建中...' : '📱 导出 APK',
                  state.isBuilding ? null : () => state.buildApk(),
                ),
              _headerButton('🔄 新建', () => state.clearChat()),
            ],
          ),
        );
      },
    );
  }

  Widget _buildProjectSelector(AppState state) {
    return PopupMenuButton<String>(
      initialValue: state.currentProjectId,
      color: const Color(0xFF2D2D3F),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      offset: const Offset(0, 36),
      onSelected: (id) => state.selectProject(id),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: const Color(0xFF7C4DFF).withAlpha(30),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: const Color(0xFF7C4DFF).withAlpha(80)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.folder_open, color: Color(0xFFB388FF), size: 16),
            const SizedBox(width: 6),
            Text(
              state.currentProjectId ?? '选择项目',
              style: const TextStyle(color: Color(0xFFB388FF), fontSize: 13),
            ),
            const SizedBox(width: 4),
            const Icon(Icons.arrow_drop_down, color: Color(0xFFB388FF), size: 18),
          ],
        ),
      ),
      itemBuilder: (context) => state.projects.map((p) {
        final id = p['id'] as String? ?? '';
        final isSelected = id == state.currentProjectId;
        return PopupMenuItem<String>(
          value: id,
          child: Row(
            children: [
              Icon(
                isSelected ? Icons.radio_button_checked : Icons.radio_button_off,
                size: 16,
                color: isSelected ? const Color(0xFF7C4DFF) : Colors.white38,
              ),
              const SizedBox(width: 8),
              Text(
                id,
                style: TextStyle(
                  color: isSelected ? const Color(0xFFB388FF) : Colors.white70,
                  fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }

  Widget _headerButton(String label, VoidCallback? onTap) {
    return Padding(
      padding: const EdgeInsets.only(left: 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color:
                const Color(0xFF7C4DFF).withAlpha(onTap != null ? 40 : 20),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            label,
            style: TextStyle(
              color:
                  onTap != null ? const Color(0xFFB388FF) : Colors.white38,
              fontSize: 12,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildChatPanel() {
    return Consumer<AppState>(
      builder: (context, state, _) {
        return ChatPanel(
          messages: state.messages,
          isLoading: state.isLoading,
          error: state.error,
          onSend: (text) => state.sendMessage(text),
        );
      },
    );
  }

  Widget _buildCodePanel() {
    return Consumer<AppState>(
      builder: (context, state, _) {
        return FileTreePanel(
          fileTree: state.fileTree,
          selectedPath: _selectedFilePath,
          currentCode: state.currentCode,
          onFileTap: (path) {
            _selectedFilePath = path;
            state.openFile(path);
          },
        );
      },
    );
  }

  Widget _buildPreviewPanel() {
    return Consumer<AppState>(
      builder: (context, state, _) {
        if (state.isLoading) return _buildToolPreview(state);
        return PreviewPanel(
          htmlContent: state.currentHtml,
          previewUrl: state.previewUrl,
        );
      },
    );
  }

  Widget _buildToolPreview(AppState state) {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: const BoxDecoration(
            color: Color(0xFF1E1E2E),
            border: Border(
                bottom: BorderSide(color: Color(0xFF3D3D5C), width: 1)),
          ),
          child: const Row(
            children: [
              Text('👁', style: TextStyle(fontSize: 18)),
              SizedBox(width: 8),
              Text('预览 / 终端',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w600)),
            ],
          ),
        ),
        Expanded(
          child: Container(
            color: const Color(0xFF1A1A2E),
            child: ListView(
              padding: const EdgeInsets.all(12),
              children: [
                if (state.toolLog.isNotEmpty)
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFF1E1E2E),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: SelectableText(
                      state.toolLog,
                      style: const TextStyle(
                        fontFamily: 'monospace',
                        fontSize: 11,
                        color: Color(0xFFB0B0B0),
                        height: 1.5,
                      ),
                    ),
                  ),
                if (state.currentProjectId != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(
                      '项目: ${state.currentProjectId}',
                      style: TextStyle(
                          color: Colors.white.withAlpha(120), fontSize: 12),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDivider({required Function(double) onDrag}) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onHorizontalDragUpdate: (details) => onDrag(details.delta.dx),
      child: MouseRegion(
        cursor: SystemMouseCursors.resizeColumn,
        child: Container(
          width: 4,
          color: const Color(0xFF2D2D3F),
          child: Center(
            child: Container(
              width: 2,
              height: 40,
              decoration: BoxDecoration(
                color: const Color(0xFF5D5D7F),
                borderRadius: BorderRadius.circular(1),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _MobileLayout extends StatelessWidget {
  const _MobileLayout();

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 3,
      child: Scaffold(
        backgroundColor: const Color(0xFF1A1A2E),
        appBar: AppBar(
          backgroundColor: const Color(0xFF1E1E2E),
          title: const Text('Vibe Coding',
              style: TextStyle(color: Colors.white, fontSize: 16)),
          bottom: const TabBar(
            indicatorColor: Color(0xFF7C4DFF),
            labelColor: Colors.white,
            unselectedLabelColor: Colors.white38,
            tabs: [
              Tab(icon: Icon(Icons.chat_bubble_outline, size: 20), text: '聊天'),
              Tab(icon: Icon(Icons.code, size: 20), text: '代码'),
              Tab(icon: Icon(Icons.visibility_outlined, size: 20), text: '预览'),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            Consumer<AppState>(
              builder: (context, state, _) => ChatPanel(
                messages: state.messages,
                isLoading: state.isLoading,
                error: state.error,
                onSend: (text) => state.sendMessage(text),
              ),
            ),
            Consumer<AppState>(
              builder: (context, state, _) =>
                  _SimpleCodeView(code: state.currentCode),
            ),
            Consumer<AppState>(
              builder: (context, state, _) =>
                  PreviewPanel(htmlContent: state.currentHtml),
            ),
          ],
        ),
      ),
    );
  }
}

class _SimpleCodeView extends StatelessWidget {
  final String code;
  const _SimpleCodeView({required this.code});

  @override
  Widget build(BuildContext context) {
    if (code.isEmpty) {
      return Center(
        child: Text('代码会在创建项目后显示',
            style: TextStyle(color: Colors.white.withAlpha(100))),
      );
    }
    return SingleChildScrollView(
      padding: const EdgeInsets.all(12),
      child: SelectableText(
        code,
        style: const TextStyle(
            fontFamily: 'monospace',
            fontSize: 12,
            color: Color(0xFFE0E0E0)),
      ),
    );
  }
}
