type Handler = (data: any) => void;

export class EventEmitter {
  private handlers: Map<string, Handler[]> = new Map();

  on(event: string, handler: Handler) {
    const list = this.handlers.get(event) || [];
    list.push(handler);
    this.handlers.set(event, list);
  }

  off(event: string, handler: Handler) {
    const list = this.handlers.get(event) || [];
    const index = list.indexOf(handler);
    if (index > -1) {
      list.splice(index, 1);
    }
  }

  emit(event: string, data: any) {
    const list = this.handlers.get(event) || [];
    list.forEach(h => h(data));
  }
}
