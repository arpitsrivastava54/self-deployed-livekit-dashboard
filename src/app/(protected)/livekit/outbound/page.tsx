import { OutboundTrunksPanel } from "@/features/livekit/components/OutboundTrunksPanel";

export default function OutboundTrunksPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Outbound trunks</h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          Dial out through your SIP provider. Set the provider edge address and caller IDs LiveKit may
          use.
        </p>
      </header>
      <OutboundTrunksPanel />
    </div>
  );
}
