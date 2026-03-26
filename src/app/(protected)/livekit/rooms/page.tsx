import { RoomsPanel } from "@/features/livekit/components/RoomsPanel";

export default function RoomsPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Rooms</h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          List, create, update metadata, and delete rooms via the LiveKit RoomService API.
        </p>
      </header>
      <RoomsPanel />
    </div>
  );
}
