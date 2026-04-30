import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:web_socket_channel/web_socket_channel.dart';
import 'models.dart';

/**
 * ChatClientAdapter (Hardened Flutter version)
 * 
 * Pure transport + stream adapter.
 * Zero deterministic logic, zero conflict resolution, zero ordering rules.
 * Relies strictly on Backend authority.
 */
class ChatClientAdapter {
  final String baseUrl;
  final String wsUrl;
  final String appId;
  
  final _messageController = StreamController<List<Message>>.broadcast();
  final Map<String, List<Message>> _store = {};
  
  WebSocketChannel? _channel;
  String? _token;

  ChatClientAdapter({
    required this.baseUrl,
    required this.wsUrl,
    required this.appId,
  });

  Stream<List<Message>> messagesStream(String conversationId) {
    return _messageController.stream.map((all) => 
      all.where((m) => m.conversationId == conversationId).toList()
    );
  }

  Future<void> connect(String token) async {
    _token = token;
    final uri = Uri.parse('$wsUrl?token=$token&appId=$appId');
    _channel = WebSocketChannel.connect(uri);

    _channel!.stream.listen((data) {
      _handleIncomingEvent(jsonDecode(data));
    });

    await _performSync();
  }

  void _handleIncomingEvent(Map<String, dynamic> event) {
    final type = event['type'];
    final data = event['data'];

    // Passive observation: if it's a message event, add it to the stream.
    // No LWW, no idempotency checks, no sorting.
    if (type.startsWith('message.')) {
      final message = Message.fromMap(data['message']);
      _passiveUpdate(message);
    }
  }

  void _passiveUpdate(Message message) {
    final list = _store[message.conversationId] ?? [];
    
    // Dumb append/replace. 
    // Logic for sequence and consistency belongs to the Backend/SDK-Core.
    final index = list.indexWhere((m) => m.id == message.id);
    if (index != -1) {
      list[index] = message;
    } else {
      list.add(message);
    }
    
    _store[message.conversationId] = list;
    _broadcast();
  }

  void _broadcast() {
    _messageController.add(_store.values.expand((x) => x).toList());
  }

  Future<void> _performSync() async {
    // Authoritative sync from Backend
    // GET /sync/:conversationId
    // ...
  }

  Future<void> sendMessage(String conversationId, String content) async {
    if (_channel == null) return;
    
    final command = {
      'type': 'message.send',
      'conversationId': conversationId,
      'content': content,
      'clientMsgId': 'flutter_${DateTime.now().millisecondsSinceEpoch}',
    };
    
    _channel!.sink.add(jsonEncode(command));
  }

  void dispose() {
    _messageController.close();
    _channel?.sink.close();
  }
}
