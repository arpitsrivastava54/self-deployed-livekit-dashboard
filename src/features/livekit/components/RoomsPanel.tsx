"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

import type { RoomJson } from "../types/livekit.types";
import { livekitService } from "../services/livekit.service";
import { RoomCreateDialog } from "./RoomCreateDialog";
import { RoomMetadataDialog } from "./RoomMetadataDialog";

function roomName(row: RoomJson): string {
  return typeof row.name === "string" ? row.name : "";
}

export function RoomsPanel() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [metaOpen, setMetaOpen] = useState(false);
  const [metaRoom, setMetaRoom] = useState<{ name: string; metadata: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.livekit.rooms,
    queryFn: () => livekitService.listRooms(),
  });

  const { mutate: removeRoom, isPending: isDeleting } = useMutation({
    mutationFn: (name: string) => livekitService.deleteRoom(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.rooms });
      toast.success("Room deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []) as RoomJson[];

  const openMetadata = (row: RoomJson) => {
    const name = roomName(row);
    if (!name) return;
    setMetaRoom({ name, metadata: typeof row.metadata === "string" ? row.metadata : "" });
    setMetaOpen(true);
  };

  return (
    <div className="space-y-8">
      <Card className="border-border/80 shadow-sm">
        <CardHeader className="flex flex-col gap-4 space-y-0 pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-lg">Rooms</CardTitle>
            <CardDescription>Active rooms on your LiveKit server (RoomService API).</CardDescription>
          </div>
          <Button type="button" className="shrink-0" onClick={() => setCreateOpen(true)}>
            Create room
          </Button>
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
              <p className="font-medium text-destructive">Could not load rooms</p>
              <p className="mt-1 text-muted-foreground">{error?.message}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          )}
          {!isLoading && !isError && rows.length === 0 && (
            <p className="text-sm text-muted-foreground">No active rooms. Create one or join a room from a client.</p>
          )}
          {!isLoading && !isError && rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">SID</TableHead>
                  <TableHead>Participants</TableHead>
                  <TableHead className="hidden md:table-cell">Metadata</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const name = roomName(row);
                  const sid = typeof row.sid === "string" ? row.sid : "—";
                  const n = row.numParticipants;
                  const count = typeof n === "number" ? n : "—";
                  const meta = typeof row.metadata === "string" ? row.metadata : "";
                  return (
                    <TableRow key={name || sid}>
                      <TableCell className="font-medium">{name || "—"}</TableCell>
                      <TableCell className="hidden max-w-[140px] truncate font-mono text-xs sm:table-cell" title={sid}>
                        {sid}
                      </TableCell>
                      <TableCell>{count}</TableCell>
                      <TableCell className="hidden max-w-[200px] truncate text-muted-foreground md:table-cell" title={meta}>
                        {meta || "—"}
                      </TableCell>
                      <TableCell className="space-x-2 text-right">
                        <Button type="button" variant="secondary" size="sm" disabled={!name} onClick={() => openMetadata(row)}>
                          Metadata
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={!name || isDeleting}
                          onClick={() => {
                            if (!name || !window.confirm(`Delete room “${name}”?`)) return;
                            removeRoom(name);
                          }}
                        >
                          Delete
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

      <RoomCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <RoomMetadataDialog
        open={metaOpen}
        onOpenChange={(o) => {
          setMetaOpen(o);
          if (!o) setMetaRoom(null);
        }}
        roomName={metaRoom?.name ?? null}
        initialMetadata={metaRoom?.metadata ?? ""}
      />
    </div>
  );
}
