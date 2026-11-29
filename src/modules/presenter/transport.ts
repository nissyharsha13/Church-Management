import type { PresenterMessage } from "./protocol";

/**
 * Transport between controllers and displays. Swappable so the same console
 * can drive a second window on this computer (BroadcastChannel) and, through
 * relays, screens elsewhere — today the presentation page OBS renders itself
 * (see src/modules/streaming/obsRelay.ts), later screens on other devices.
 */
export interface PresenterTransport {
  send(msg: PresenterMessage): void;
  subscribe(fn: (msg: PresenterMessage) => void): () => void;
  close(): void;
}

export const CHANNEL = "church-presenter-v1";

export class BroadcastTransport implements PresenterTransport {
  private ch: BroadcastChannel;
  constructor(name = CHANNEL) {
    this.ch = new BroadcastChannel(name);
  }
  send(msg: PresenterMessage) {
    this.ch.postMessage(msg);
  }
  subscribe(fn: (msg: PresenterMessage) => void) {
    const h = (e: MessageEvent<PresenterMessage>) => fn(e.data);
    this.ch.addEventListener("message", h);
    return () => this.ch.removeEventListener("message", h);
  }
  close() {
    this.ch.close();
  }
}

// ---------- Relays (in-page registry) ----------
// A relay carries messages to screens this window can't reach with
// BroadcastChannel. Every transport in this window also sends to the relays
// and hears what they receive.

type Listener = (msg: PresenterMessage) => void;
const relaySenders = new Set<(msg: PresenterMessage) => void>();
const relayListeners = new Set<Listener>();

export interface RelayHandle {
  /** Hand a message that arrived over the relay to this window's transports. */
  receive(msg: PresenterMessage): void;
  dispose(): void;
}

/** Register a relay. Announces a "hello" so the controller sends its current state right away. */
export function registerRelay(send: (msg: PresenterMessage) => void): RelayHandle {
  relaySenders.add(send);
  const receive = (msg: PresenterMessage) => relayListeners.forEach((fn) => fn(msg));
  receive({ type: "hello" });
  return { receive, dispose: () => { relaySenders.delete(send); } };
}

class RelayedTransport implements PresenterTransport {
  constructor(private inner: PresenterTransport) {}
  send(msg: PresenterMessage) {
    this.inner.send(msg);
    relaySenders.forEach((s) => { try { s(msg); } catch { /* relay down */ } });
  }
  subscribe(fn: Listener) {
    const off = this.inner.subscribe(fn);
    relayListeners.add(fn);
    return () => { off(); relayListeners.delete(fn); };
  }
  close() {
    this.inner.close();
  }
}

export function createTransport(): PresenterTransport {
  return new RelayedTransport(new BroadcastTransport());
}

/** A transport that goes nowhere: rehearsal in Plan mode (nothing reaches screens or OBS). */
export function nullTransport(): PresenterTransport {
  return { send() {}, subscribe() { return () => {}; }, close() {} };
}
