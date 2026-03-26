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

import { DispatchRuleCreateDialog } from "./DispatchRuleCreateDialog";
import { DispatchRuleEditDialog } from "./DispatchRuleEditDialog";
import { livekitService } from "../services/livekit.service";
import type { DispatchRuleListItem } from "../types/livekit.types";

function truncateId(id: string, max = 14) {
  if (id.length <= max) return id;
  return `${id.slice(0, max)}…`;
}

function resolveRoomPrefix(row: DispatchRuleListItem): string {
  return row.rule?.dispatchRuleIndividual?.roomPrefix ?? "—";
}

export function DispatchRulesPanel() {
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<DispatchRuleListItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.livekit.dispatchRules,
    queryFn: () => livekitService.listDispatchRules(),
  });

  const rows = (data ?? []) as DispatchRuleListItem[];

  return (
    <div className="space-y-8">
      <Card className="border-border/80 shadow-sm">
        <CardHeader className="flex flex-col gap-4 space-y-0 pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-lg">Dispatch rules</CardTitle>
            <CardDescription>Inbound routing configuration for SIP calls.</CardDescription>
          </div>
          <Button type="button" className="shrink-0" onClick={() => setCreateOpen(true)}>
            Add dispatch rule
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
              <p className="font-medium text-destructive">Could not load dispatch rules</p>
              <p className="mt-1 text-muted-foreground">{error?.message}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          )}
          {!isLoading && !isError && rows.length === 0 && (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
              <p className="text-sm font-medium text-foreground">No dispatch rules yet.</p>
            </div>
          )}
          {!isLoading && !isError && rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Room prefix</TableHead>
                  <TableHead className="hidden md:table-cell">Rule ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const id = row.sipDispatchRuleId ?? "";
                  return (
                    <TableRow
                      key={id || `${row.name ?? "rule"}-${resolveRoomPrefix(row)}`}
                      className={id ? "cursor-pointer" : "cursor-not-allowed opacity-60"}
                      onClick={() => {
                        if (!id) return;
                        setSelectedRule(row);
                      }}
                    >
                      <TableCell className="font-medium">{row.name ?? "—"}</TableCell>
                      <TableCell className="max-w-[220px] truncate text-muted-foreground">
                        {resolveRoomPrefix(row)}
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

      <DispatchRuleCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
      <DispatchRuleEditDialog
        rule={selectedRule}
        open={selectedRule !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRule(null);
        }}
      />
    </div>
  );
}
