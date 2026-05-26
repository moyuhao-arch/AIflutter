import 'package:flutter/foundation.dart';
import '../models/message.dart';
import '../services/chat_service.dart';

class AppState extends ChangeNotifier {
  final ChatService _chatService = ChatService();

  List<ChatMessage> _messages = [];
  String _currentCode = '';
  String _currentHtml = '';
  String _toolLog = '';
  bool _isLoading = false;
  String? _error;
  String? _currentProjectId;
  List<dynamic> _fileTree = [];
  String _projectType = 'html'; // html | flutter | node
  List<Map<String, dynamic>> _projects = [];

  AppState() {
    _init();
  }

  Future<void> _init() async {
    await loadProjects();
    if (_projects.isNotEmpty && _currentProjectId == null) {
      _currentProjectId = _projects.first['id'] as String?;
      if (_currentProjectId != null) {
        await _loadProjectPreview();
      }
    }
  }

  List<Map<String, dynamic>> get projects => _projects;

  Future<void> loadProjects() async {
    try {
      _projects = await _chatService.getProjects();
      notifyListeners();
    } catch (_) {}
  }

  Future<void> selectProject(String id) async {
    if (_currentProjectId == id) return;
    _currentProjectId = id;
    notifyListeners();
    await _loadProjectPreview();
  }

  List<ChatMessage> get messages => _messages;
  String get currentCode => _currentCode;
  String get currentHtml => _currentHtml;
  String get toolLog => _toolLog;
  bool get isLoading => _isLoading;
  String? get error => _error;
  String? get currentProjectId => _currentProjectId;
  List<dynamic> get fileTree => _fileTree;

  void addUserMessage(String content) {
    final msg = ChatMessage(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      role: 'user',
      content: content,
    );
    _messages = [..._messages, msg];
    _error = null;
    notifyListeners();
  }

  Future<void> sendMessage(String content) async {
    addUserMessage(content);

    final assistantMsg = ChatMessage(
      id: 'assistant_${DateTime.now().millisecondsSinceEpoch}',
      role: 'assistant',
      content: '',
    );
    _messages = [..._messages, assistantMsg];
    _isLoading = true;
    _toolLog = '';
    notifyListeners();

    try {
      final buffer = StringBuffer();
      await for (final event
          in _chatService.sendMessage(content, projectId: _currentProjectId)) {
        switch (event.type) {
          case 'text':
            if (event.data != null) {
              buffer.write(event.data);
              _updateAssistantMessage(assistantMsg.id, buffer.toString());
            }
            break;

          case 'tool_use':
            _toolLog += '\n🔧 ${event.toolName}';
            if (event.toolInput != null) {
              final input = _formatToolInput(event.toolInput!);
              if (input.length < 80) {
                _toolLog += ': $input';
              }
              // Auto-detect project creation
              if (event.toolName == 'create_project') {
                _currentProjectId = event.toolInput!['name'] as String?;
                _projectType =
                    (event.toolInput!['type'] as String?) ?? 'html';
              }
            }
            _updateAssistantMessage(
                assistantMsg.id, buffer.toString());
            break;

          case 'tool_result':
            if (event.data != null) {
              _toolLog +=
                  '\n   ${event.data!.length > 100 ? event.data!.substring(0, 100) + '...' : event.data}';
            }
            notifyListeners();
            break;

          case 'error':
            _error = event.data;
            break;

          case 'done':
            // Agent finished — load project files and preview
            _loadProjectPreview();
            break;
        }
        _extractCode(buffer.toString());
        notifyListeners();
      }
    } catch (e) {
      _error = e.toString();
      _messages = _messages.where((m) => m.id != assistantMsg.id).toList();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void _updateAssistantMessage(String id, String content) {
    final idx = _messages.indexWhere((m) => m.id == id);
    if (idx != -1) {
      _messages[idx] = ChatMessage(
        id: id,
        role: 'assistant',
        content: content,
      );
    }
  }

  String _formatToolInput(Map<String, dynamic> input) {
    final entries = input.entries.take(3).map((e) => '${e.key}=${e.value}');
    return entries.join(', ');
  }

  void _extractCode(String content) {
    final htmlBlock = RegExp(
        r'```(?:html|dart|js|css)?\s*\n?([\s\S]*?)```',
        multiLine: true);
    final match = htmlBlock.firstMatch(content);
    if (match != null) {
      final code = match.group(1)!.trim();
      if (code.isNotEmpty) {
        _currentCode = code;
        if (code.contains('<') && code.contains('>')) {
          _currentHtml = code;
        }
        return;
      }
    }
  }

  void clearChat() {
    _messages = [];
    _currentCode = '';
    _currentHtml = '';
    _toolLog = '';
    _error = null;
    notifyListeners();
  }

  void setProjectId(String? id) {
    _currentProjectId = id;
    if (id != null) _loadProjectPreview();
    notifyListeners();
  }

  bool _isBuilding = false;
  String _buildOutput = '';

  bool get isBuilding => _isBuilding;
  String get buildOutput => _buildOutput;

  Future<void> buildApk() async {
    if (_currentProjectId == null || _isBuilding) return;
    _isBuilding = true;
    _buildOutput = 'Starting flutter build apk...\n';
    notifyListeners();

    try {
      final result = await _chatService.buildApk(_currentProjectId!);
      _buildOutput = result['output'] as String? ?? '';
      _buildOutput += '\n\n${result['success'] == true ? '✅ Build succeeded! APK is in build/app/outputs/flutter-apk/' : '❌ Build failed'}';
    } catch (e) {
      _buildOutput = 'Build error: $e';
    }
    _isBuilding = false;
    notifyListeners();
  }

  Future<void> openFile(String filePath) async {
    if (_currentProjectId == null) return;
    try {
      final content =
          await _chatService.getFileContent(_currentProjectId!, filePath);
      if (content != null) {
        _currentCode = content;
        notifyListeners();
      }
    } catch (_) {}
  }

  Future<void> _loadProjectPreview() async {
    if (_currentProjectId == null) return;

    try {
      _fileTree = await _chatService.getProjectFiles(_currentProjectId!);
      notifyListeners();

      // Try loading main.dart for code panel
      final mainDart =
          await _chatService.getFileContent(_currentProjectId!, 'lib/main.dart');
      if (mainDart != null) {
        _currentCode = mainDart;
        notifyListeners();
      }

      // For preview, point to web build URL
      _currentHtml = ''; // Reset HTML preview, use URL-based instead
    } catch (_) {}
  }

  String get previewUrl =>
      _currentProjectId != null
          ? 'http://localhost:5199'
          : '';
}
