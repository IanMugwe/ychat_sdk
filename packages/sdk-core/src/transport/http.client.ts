import { Message, SdkConfig } from '../core/types';

export class HttpClient {
  constructor(private config: SdkConfig) {}

  /**
   * Fetches messages from the backend that the client missed.
   * Path: GET /api/chat/sync/:conversationId?lastSeq=
   */
  async sync(conversationId: string, lastSeq: number, token: string): Promise<Message[]> {
    // The backend endpoint is registered at /api/chat/sync/:conversationId
    const url = `${this.config.baseUrl}/api/chat/sync/${conversationId}?lastSeq=${lastSeq}`;
    
    console.log(`[HttpClient] Syncing ${conversationId} from seq ${lastSeq}...`);

    try {
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Sync failed with status: ${response.status}. ${errorText}`);
      }

      const messages = await response.json();
      console.log(`[HttpClient] Successfully synced ${messages.length} messages.`);
      return messages;
    } catch (error) {
      console.error(`[HttpClient] Sync fetch failure:`, error);
      throw error;
    }
  }
}
