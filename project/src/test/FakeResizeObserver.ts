// Stands in for ResizeObserver, which jsdom lacks, and lets a test report a new width to every observer.
export class FakeResizeObserver {
  private static readonly watching = new Set<FakeResizeObserver>();
  private readonly targets: Element[] = [];

  constructor(private readonly callback: ResizeObserverCallback) {}

  static resizeAll(width: number) {
    for (const observer of FakeResizeObserver.watching) {
      const entries = observer.targets.map((target) => ({ target, contentRect: { width } }) as ResizeObserverEntry);
      observer.callback(entries, observer as unknown as ResizeObserver);
    }
  }

  static countWatching() {
    return FakeResizeObserver.watching.size;
  }

  observe(target: Element) {
    this.targets.push(target);
    FakeResizeObserver.watching.add(this);
  }

  disconnect() {
    FakeResizeObserver.watching.delete(this);
  }
}
