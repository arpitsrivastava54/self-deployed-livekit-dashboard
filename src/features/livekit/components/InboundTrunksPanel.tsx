"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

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

import { InboundTrunkCreateDialog } from "./InboundTrunkCreateDialog";
import { livekitService } from "../services/livekit.service";
import type { InboundTrunkListItem } from "../types/livekit.types";

function truncateId(id: string, max = 14) {
  if (id.length <= max) return id;
  return `${id.slice(0, max)}…`;
}

function numbersPreview(numbers: unknown): string {
  if (!Array.isArray(numbers) || numbers.length === 0) return "—";
  const first = String(numbers[0]);
  if (numbers.length === 1) return first.length > 28 ? `${first.slice(0, 28)}…` : first;
  return `${first.length > 20 ? `${first.slice(0, 20)}…` : first} (+${numbers.length - 1})`;
}

export function InboundTrunksPanel() {
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.livekit.inboundTrunks,
    queryFn: () => livekitService.listInboundTrunks(),
  });

  const rows = (data ?? []) as InboundTrunkListItem[];

  return (
    <div className="space-y-8">
      <Card className="border-border/80 shadow-sm">
        <CardHeader className="flex flex-col gap-4 space-y-0 pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-lg">Inbound trunks</CardTitle>
            <CardDescription>
              Trunks that accept inbound PSTN calls into LiveKit. Add a new trunk to route phone calls into
              your rooms.
            </CardDescription>
          </div>
          <Button type="button" className="shrink-0" onClick={() => setCreateOpen(true)}>
            Add inbound trunk
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="space-y-3 rounded-lg border border-border p-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-3/4" />
            </div>
          )}
          {isError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
              <p className="font-medium text-destructive">Could not load trunks</p>
              <p className="mt-1 text-muted-foreground">{error?.message}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          )}
          {!isLoading && !isError && rows.length === 0 && (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
              <p className="text-sm font-medium text-foreground">No inbound trunks yet.</p>
            </div>
          )}
          {!isLoading && !isError && rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Numbers</TableHead>
                  <TableHead className="hidden md:table-cell">Trunk ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const id = row.sipTrunkId ?? "";
                  return (
                    <TableRow key={id || JSON.stringify(row)}>
                      <TableCell className="font-medium">{row.name ?? "—"}</TableCell>
                      <TableCell
                        className="max-w-[220px] truncate text-muted-foreground"
                        title={Array.isArray(row.numbers) ? row.numbers.join(", ") : undefined}
                      >
                        {numbersPreview(row.numbers)}
                      </TableCell>
                      <TableCell
                        className="hidden font-mono text-xs text-muted-foreground md:table-cell"
                        title={id || undefined}
                      >
                        {id ? truncateId(id) : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <InboundTrunkCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
