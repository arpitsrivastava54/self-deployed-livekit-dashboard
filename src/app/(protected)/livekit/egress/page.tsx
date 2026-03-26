import { EgressPanel } from "@/features/livekit/components/EgressPanel";

export default function EgressPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Egress</h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          List egress jobs and start room composite recording to a file path on your egress worker.
        </p>
      </header>
      <EgressPanel />
    </div>
  );
}
