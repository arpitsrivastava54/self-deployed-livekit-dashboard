"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { queryKeys } from "@/constants/queryKeys";

import type { EgressInfoJson } from "../types/livekit.types";
import { livekitService } from "../services/livekit.service";
import { EgressDetailDialog } from "./EgressDetailDialog";
import { EgressStartDialog } from "./EgressStartDialog";
import { EgressStopConfirmDialog } from "./EgressStopConfirmDialog";

function egressId(row: EgressInfoJson): string {
  const raw = row.egressId ?? row.egress_id;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return "";
}

function egressRoom(row: EgressInfoJson): string {
  return typeof row.roomName === "string" ? row.roomName : "—";
}

function egressStatusValue(status: unknown): number | undefined {
  if (typeof status === "number" && Number.isFinite(status)) return status;
  if (typeof status === "string") {
    const n = Number(status);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function statusLabel(status: unknown): string {
  const s = egressStatusValue(status);
  const map: Record<number, string> = {
    0: "Starting",
    1: "Active",
    2: "Ending",
    3: "Complete",
    4: "Failed",
    5: "Aborted",
    6: "Limit reached",
  };
  if (s === undefined) return String(status ?? "—");
  return map[s] ?? `Status ${s}`;
}

function canStopEgress(status: unknown): boolean {
  const s = egressStatusValue(status);
  if (s === undefined) return false;
  return s === 0 || s === 1 || s === 2;
}

function formatDateTime(value: unknown): string {
  if (!value) return "—";
  if (typeof value === "string" || typeof value === "number") {
    const raw = typeof value === "string" ? value.trim() : value;
    const asNumber = Number(raw);
    if (!Number.isFinite(asNumber)) return "—";

    // Heuristic conversion by epoch magnitude:
    // seconds(1e9), milliseconds(1e12), microseconds(1e15), nanoseconds(1e18+).
    const abs = Math.abs(asNumber);
    let ms = asNumber;
    if (abs >= 1e17) {
      ms = asNumber / 1_000_000; // nanoseconds -> milliseconds
    } else if (abs >= 1e14) {
      ms = asNumber / 1_000; // microseconds -> milliseconds
    } else if (abs < 1e11) {
      ms = asNumber * 1_000; // seconds -> milliseconds
    }

    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
  }
  if (typeof value === "object") {
    const maybe = value as { seconds?: unknown; nanos?: unknown };
    const seconds = typeof maybe.seconds === "number" ? maybe.seconds : Number(maybe.seconds);
    const nanos = typeof maybe.nanos === "number" ? maybe.nanos : Number(maybe.nanos);
    if (Number.isFinite(seconds)) {
      const ms = seconds * 1000 + (Number.isFinite(nanos) ? nanos / 1_000_000 : 0);
      const d = new Date(ms);
      return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
    }
  }
  return "—";
}

function startedAt(row: EgressInfoJson): string {
  const raw = row.startedAt ?? row.started_at ?? row.startAt ?? row.start_at;
  return formatDateTime(raw);
}

function endedAt(row: EgressInfoJson): string {
  const raw = row.endedAt ?? row.ended_at ?? row.endAt ?? row.end_at;
  return formatDateTime(raw);
}

function recordingLocation(row: EgressInfoJson): string | null {
  const fileObject = row.file as { location?: unknown } | undefined;
  const topLevel =
    typeof row.location === "string"
      ? row.location
      : typeof fileObject?.location === "string"
        ? fileObject.location
        : null;
  if (topLevel && topLevel.trim()) return topLevel.trim();

  if (Array.isArray(row.fileResults)) {
    for (const item of row.fileResults) {
      if (item && typeof item === "object" && "location" in item) {
        const value = (item as { location?: unknown }).location;
        if (typeof value === "string" && value.trim()) return value.trim();
      }
    }
  }

  return null;
}

type PendingStop = {
  egressId: string;
  roomName: string;
  statusLabel: string;
};

export function EgressPanel() {
  const queryClient = useQueryClient();
  const [startOpen, setStartOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [pendingStop, setPendingStop] = useState<PendingStop | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailRow, setDetailRow] = useState<EgressInfoJson | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [...queryKeys.livekit.egress, statusFilter],
    queryFn: () =>
      livekitService.listEgress({
        status: statusFilter === "all" ? undefined : Number(statusFilter),
      }),
  });

  const { mutate: stop, isPending: isStopping } = useMutation({
    mutationFn: (id: string) => livekitService.stopEgress(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.egress });
      toast.success("Egress stop requested");
      setStopDialogOpen(false);
      setPendingStop(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleStopDialogOpenChange = (open: boolean) => {
    setStopDialogOpen(open);
    if (!open) setPendingStop(null);
  };

  const handleDetailOpenChange = (open: boolean) => {
    setDetailOpen(open);
    if (!open) setDetailRow(null);
  };

  const rows = (data ?? []) as EgressInfoJson[];

  return (
    <div className="space-y-8">
      <Card className="border-border/80 shadow-sm">
        <CardHeader className="flex flex-col gap-4 space-y-0 pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-lg">Egress</CardTitle>
            <CardDescription>Room composite and other egress jobs (Egress API).</CardDescription>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="0">Starting</SelectItem>
                <SelectItem value="1">Active</SelectItem>
                <SelectItem value="2">Ending</SelectItem>
                <SelectItem value="3">Complete</SelectItem>
                <SelectItem value="4">Failed</SelectItem>
                <SelectItem value="5">Aborted</SelectItem>
                <SelectItem value="6">Limit reached</SelectItem>
              </SelectContent>
            </Select>
            <Button type="button" className="shrink-0" onClick={() => setStartOpen(true)}>
              Start room composite
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="space-y-3 rounded-lg border border-border p-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          )}
          {isError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
              <p className="font-medium text-destructive">Could not load egress</p>
              <p className="mt-1 text-muted-foreground">{error?.message}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          )}
          {!isLoading && !isError && rows.length === 0 && (
            <p className="text-sm text-muted-foreground">No egress jobs yet. Start a room composite to record.</p>
          )}
          {!isLoading && !isError && rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Egress ID</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Started at</TableHead>
                  <TableHead>Ended at</TableHead>
                  <TableHead>Recording</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const id = egressId(row);
                  const stoppable = canStopEgress(row.status);
                  const fileUrl = recordingLocation(row);
                  return (
                    <TableRow
                      key={id || JSON.stringify(row)}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => {
                        setDetailRow(row);
                        setDetailOpen(true);
                      }}
                    >
                      <TableCell className="max-w-[160px] truncate font-mono text-xs" title={id}>
                        {id || "—"}
                      </TableCell>
                      <TableCell>{egressRoom(row)}</TableCell>
                      <TableCell>{statusLabel(row.status)}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {startedAt(row)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {endedAt(row)}
                      </TableCell>
                      <TableCell>
                        {fileUrl ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(fileUrl, "_blank", "noopener,noreferrer");
                            }}
                          >
                            View recording
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">N/A</span>
                        )}
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={!id || !stoppable || isStopping}
                          onClick={() => {
                            if (!id) return;
                            setPendingStop({
                              egressId: id,
                              roomName: egressRoom(row),
                              statusLabel: statusLabel(row.status),
                            });
                            setStopDialogOpen(true);
                          }}
                        >
                          End
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <EgressStartDialog open={startOpen} onOpenChange={setStartOpen} />

      <EgressDetailDialog open={detailOpen} onOpenChange={handleDetailOpenChange} row={detailRow} />

      <EgressStopConfirmDialog
        open={stopDialogOpen}
        onOpenChange={handleStopDialogOpenChange}
        egressId={pendingStop?.egressId ?? ""}
        roomName={pendingStop?.roomName ?? "—"}
        statusLabel={pendingStop?.statusLabel ?? "—"}
        isPending={isStopping}
        onConfirm={() => {
          const targetId = pendingStop?.egressId;
          if (targetId) stop(targetId);
        }}
      />
    </div>
  );
}
