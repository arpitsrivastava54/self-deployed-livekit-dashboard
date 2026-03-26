/**
 * Twirp / server SDK expects HTTPS (or HTTP) base URL, not WebSocket URLs.
 */
export function livekitUrlToHttpBase(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, "");
  if (trimmed.startsWith("wss://")) {
    return `https://${trimmed.slice("wss://".length)}`;
  }
  if (trimmed.startsWith("ws://")) {
    return `http://${trimmed.slice("ws://".length)}`;
  }
  return trimmed;
}
