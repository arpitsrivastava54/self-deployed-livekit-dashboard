import { InboundTrunksPanel } from "@/features/livekit/components/InboundTrunksPanel";

export default function InboundTrunksPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Inbound trunks</h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          Accept inbound PSTN/SIP calls into LiveKit. Configure numbers and optional digest auth; list
          reflects your self-hosted server.
        </p>
      </header>
      <InboundTrunksPanel />
    </div>
  );
}
