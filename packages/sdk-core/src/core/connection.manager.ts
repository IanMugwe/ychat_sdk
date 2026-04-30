import { ConnectionState } from './types';

export class ConnectionManager {
  private state: ConnectionState = ConnectionState.DISCONNECTED;
  private retryCount = 0;
  private maxRetries = 10;
  private retryDelay = 2000; 

  constructor(
    private onStateChange: (state: ConnectionState) => void,
    private onReconnect: () => Promise<void>
  ) {}

  getState(): ConnectionState {
    return this.state;
  }

  setState(newState: ConnectionState) {
    if (this.state === newState) return;
    
    console.log(`[ConnectionManager] State change: ${this.state} -> ${newState}`);
    this.state = newState;
    this.onStateChange(newState);
  }

  /**
   * Handle an intentional connection request
   */
  async connect() {
    this.retryCount = 0;
    this.setState(ConnectionState.CONNECTING);
    try {
      await this.onReconnect();
    } catch (error) {
      this.handleFailure();
    }
  }

  /**
   * Handle unexpected disconnection or connection failure
   */
  handleFailure() {
    if (this.state === ConnectionState.DISCONNECTED) return;
    
    this.setState(ConnectionState.DISCONNECTED);
    
    if (this.retryCount < this.maxRetries) {
      this.startRetryTimer();
    } else {
      console.error('[ConnectionManager] Max connection retries reached.');
    }
  }

  private startRetryTimer() {
    this.retryCount++;
    // Exponential backoff: 2s, 4s, 8s, 16s...
    const delay = this.retryDelay * Math.pow(2, this.retryCount - 1);
    
    console.log(`[ConnectionManager] Retrying in ${delay}ms... (Attempt ${this.retryCount})`);
    
    setTimeout(() => {
      if (this.state === ConnectionState.DISCONNECTED) {
        this.connect();
      }
    }, delay);
  }

  /**
   * Successfully connected and synced
   */
  handleSuccess() {
    this.retryCount = 0;
    this.setState(ConnectionState.CONNECTED);
  }
}
