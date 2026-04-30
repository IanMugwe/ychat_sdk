/**
 * Dumb DTOs for Flutter
 * 
 * Data containers ONLY. 
 * Zero business logic, zero computed fields, zero deterministic rules.
 */
class Message {
  final String id;
  final String content;
  final String senderId;
  final String conversationId;
  final int seq;
  final String? replyToId;
  final bool isEdited;
  final List<Reaction> reactions;
  final int createdAt;

  Message({
    required this.id,
    required this.content,
    required this.senderId,
    required this.conversationId,
    required this.seq,
    this.replyToId,
    required this.isEdited,
    required this.reactions,
    required this.createdAt,
  });

  factory Message.fromMap(Map<String, dynamic> map) {
    return Message(
      id: map['id'],
      content: map['content'] ?? '',
      senderId: map['senderId'],
      conversationId: map['conversationId'],
      seq: map['seq'],
      replyToId: map['replyToId'],
      isEdited: map['isEdited'] ?? false,
      reactions: (map['reactions'] as List? ?? [])
          .map((r) => Reaction.fromMap(r))
          .toList(),
      createdAt: map['createdAt'],
    );
  }
}

class Reaction {
  final String userId;
  final String emoji;
  final int createdAt;

  Reaction({
    required this.userId,
    required this.emoji,
    required this.createdAt,
  });

  factory Reaction.fromMap(Map<String, dynamic> map) {
    return Reaction(
      userId: map['userId'],
      emoji: map['emoji'],
      createdAt: map['createdAt'],
    );
  }
}
