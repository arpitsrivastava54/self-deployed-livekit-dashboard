import { TokenPanel } from "@/features/livekit/components/TokenPanel";

export default function AccessTokenPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Access token</h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          Mint short-lived JWTs for participants to join a room with the LiveKit client SDKs. Secrets
          never leave the server.
        </p>
      </header>
      <TokenPanel />
    </div>
  );
}
