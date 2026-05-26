import 'dart:async';
import 'dart:convert';
import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

String get _defaultBaseUrl {
  if (kIsWeb) return '';
  if (Platform.isAndroid) return 'http://10.0.2.2:3006';
  return 'http://localhost:3005';
}

class AgentEvent {
  final String type; // "text" | "tool_use" | "tool_result" | "error" | "done"
  final String? data;
  final String? toolName;
  final Map<String, dynamic>? toolInput;

  AgentEvent({
    required this.type,
    this.data,
    this.toolName,
    this.toolInput,
  });

  factory AgentEvent.fromJson(Map<String, dynamic> json) {
    return AgentEvent(
      type: json['type'] as String? ?? 'text',
      data: json['data'] as String?,
      toolName: json['toolName'] as String?,
      toolInput: json['toolInput'] as Map<String, dynamic>?,
    );
  }
}

class ChatService {
  final String baseUrl;
  final String sessionId;

  ChatService({String? baseUrl})
      : baseUrl = baseUrl ?? _defaultBaseUrl,
        sessionId = DateTime.now().millisecondsSinceEpoch.toRadixString(36);

  Future<List<Map<String, dynamic>>> getProjects() async {
    final res = await http.get(Uri.parse('$baseUrl/api/projects'));
    if (res.statusCode == 200) {
      return List<Map<String, dynamic>>.from(jsonDecode(res.body));
    }
    return [];
  }

  Future<List<dynamic>> getProjectFiles(String projectId) async {
    final res =
        await http.get(Uri.parse('$baseUrl/api/projects/$projectId/files'));
    if (res.statusCode == 200) {
      return jsonDecode(res.body) as List<dynamic>;
    }
    return [];
  }

  Future<String?> getFileContent(String projectId, String filePath) async {
    final res = await http.get(Uri.parse(
        '$baseUrl/api/projects/$projectId/file?path=${Uri.encodeComponent(filePath)}'));
    if (res.statusCode == 200) {
      final data = jsonDecode(res.body);
      return data['content'] as String?;
    }
    return null;
  }

  Future<Map<String, dynamic>> buildApk(String projectId) async {
    final res =
        await http.post(Uri.parse('$baseUrl/api/projects/$projectId/build'));
    if (res.statusCode == 200) {
      return jsonDecode(res.body) as Map<String, dynamic>;
    }
    return {'success': false, 'output': '构建失败: ${res.statusCode}'};
  }

  Stream<AgentEvent> sendMessage(String message, {String? projectId}) async* {
    final client = http.Client();
    final request = http.Request('POST', Uri.parse('$baseUrl/api/agent/chat'));
    request.headers['Content-Type'] = 'application/json';
    request.body = jsonEncode({
      'message': message,
      if (projectId != null) 'projectId': projectId,
      'sessionId': sessionId,
    });

    try {
      final response = await client.send(request);
      if (response.statusCode != 200) {
        throw Exception('服务器返回错误: ${response.statusCode}');
      }

      await for (final chunk in response.stream.transform(utf8.decoder)) {
        for (final line in chunk.split('\n')) {
          if (line.startsWith('data: ')) {
            final data = line.substring(6);
            try {
              final json = jsonDecode(data) as Map<String, dynamic>;
              yield AgentEvent.fromJson(json);
            } catch (_) {}
          }
        }
      }
    } finally {
      client.close();
    }
  }
}
