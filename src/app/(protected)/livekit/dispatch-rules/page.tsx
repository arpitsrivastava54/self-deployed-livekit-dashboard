import { DispatchRulesPanel } from "@/features/livekit/components/DispatchRulesPanel";

export default function DispatchRulesPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Dispatch rules</h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          Map inbound SIP calls to LiveKit rooms — direct (single room) or individual (per-caller
          rooms).
        </p>
      </header>
      <DispatchRulesPanel />
    </div>
  );
}
