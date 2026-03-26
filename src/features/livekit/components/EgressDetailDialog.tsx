"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { EgressInfoJson } from "../types/livekit.types";

interface EgressDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: EgressInfoJson | null;
}

export function EgressDetailDialog({ open, onOpenChange, row }: EgressDetailDialogProps) {
  const json = row ? JSON.stringify(row, null, 2) : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      toast.success("Copied JSON");
    } catch {
      toast.error("Could not copy");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(90vh,840px)] w-full max-w-3xl flex-col gap-4">
        <DialogHeader>
          <DialogTitle>Egress details</DialogTitle>
          <DialogDescription>
            All fields returned for this job (LiveKit egress JSON). Click a table row to open this view.
          </DialogDescription>
        </DialogHeader>
        <div className="flex shrink-0 justify-end">
          <Button type="button" variant="outline" size="sm" disabled={!json} onClick={() => void copy()}>
            Copy JSON
          </Button>
        </div>
        <pre className="min-h-0 flex-1 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere">
          {json || "—"}
        </pre>
      </DialogContent>
    </Dialog>
  );
}
