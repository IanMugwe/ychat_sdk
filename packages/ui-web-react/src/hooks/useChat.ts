import { useState, useEffect, useCallback } from 'react';
import { ChatClient, Message } from '@yohpal/chat-sdk';

/**
 * useChat Hook (Hardened Version)
 * 
 * A passive observer of the SDK Truth Engine.
 * Zero internal logic, zero caching, zero reconciliation.
 */
export function useChat(client: ChatClient, conversationId: string) {
  // Pure rendering state
  const [messages, setMessages] = useState<Message[]>(() => client.getMessages(conversationId));
  const [connectionState, setConnectionState] = useState(() => client.getConnectionState());

  useEffect(() => {
    // 1. Passive subscription to SDK message stream
    const unsubMessages = client.subscribe('messages', (conversationMessages: Message[]) => {
      // Only update if the SDK authoritative broadcast matches this conversation
      if (conversationMessages.length > 0 && conversationMessages[0].conversationId === conversationId) {
        setMessages(conversationMessages);
      }
    });

    // 2. Passive subscription to SDK connection stream
    const unsubConn = client.subscribe('connection', (state) => {
      setConnectionState(state);
    });

    // Sync initial state
    setMessages(client.getMessages(conversationId));

    return () => {
      unsubMessages();
      unsubConn();
    };
  }, [client, conversationId]);

  // Invocation Layer (Passthrough to SDK)
  
  const sendMessage = useCallback((content: string, replyToId?: string) => {
    return client.sendMessage(conversationId, content, replyToId);
  }, [client, conversationId]);

  const editMessage = useCallback((messageId: string, content: string) => {
    return client.editMessage(messageId, content);
  }, [client]);

  const deleteMessage = useCallback((messageId: string) => {
    return client.deleteMessage(messageId);
  }, [client]);

  const react = useCallback((messageId: string, emoji: string) => {
    return client.react(messageId, emoji);
  }, [client]);

  const unreact = useCallback((messageId: string, emoji: string) => {
    return client.unreact(messageId, emoji);
  }, [client]);

  return {
    messages,
    connectionState,
    sendMessage,
    editMessage,
    deleteMessage,
    react,
    unreact
  };
}
