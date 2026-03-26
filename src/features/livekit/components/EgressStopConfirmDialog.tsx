"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface EgressStopConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  egressId: string;
  roomName: string;
  statusLabel: string;
  isPending: boolean;
  onConfirm: () => void;
}

/**
 * Confirms stopping (ending) an active egress job before calling the API.
 * Uses the same Dialog primitive as EgressStartDialog for reliable controlled open state.
 */
export function EgressStopConfirmDialog({
  open,
  onOpenChange,
  egressId,
  roomName,
  statusLabel,
  isPending,
  onConfirm,
}: EgressStopConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>End this egress?</DialogTitle>
          <DialogDescription>
            This calls LiveKit to stop the egress job (same as delete/end in the API). Recording or streaming
            may stop immediately.
          </DialogDescription>
        </DialogHeader>
        <ul className="list-inside list-disc text-left text-xs font-mono text-foreground/90">
          <li>Room: {roomName}</li>
          <li>Status: {statusLabel}</li>
          <li className="break-all">ID: {egressId || "—"}</li>
        </ul>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending || !egressId}
            onClick={() => onConfirm()}
          >
            {isPending ? "Stopping…" : "End egress"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
