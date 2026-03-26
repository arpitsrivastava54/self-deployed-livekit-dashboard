"use client";

import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

interface JsonListCardProps {
  title: string;
  description: string;
  /** e.g. primary “Add …” button aligned top-right on larger screens */
  headerAction?: ReactNode;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  items: Record<string, unknown>[];
  emptyMessage: string;
  emptyCta?: ReactNode;
  onRetry?: () => void;
}

export function JsonListCard({
  title,
  description,
  headerAction,
  isLoading,
  isError,
  errorMessage,
  items,
  emptyMessage,
  emptyCta,
  onRetry,
}: JsonListCardProps) {
  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-col gap-4 space-y-0 pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && (
          <div className="space-y-3 rounded-lg border border-border p-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        )}
        {isError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
            <p className="text-destructive font-medium">Could not load data</p>
            <p className="mt-1 text-muted-foreground">{errorMessage}</p>
            {onRetry && (
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onRetry}>
                Try again
              </Button>
            )}
          </div>
        )}
        {!isLoading && !isError && items.length === 0 && (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">{emptyMessage}</p>
            {emptyCta && <div className="mt-4 flex justify-center">{emptyCta}</div>}
          </div>
        )}
        {!isLoading && !isError && items.length > 0 && (
          <ul className="space-y-3">
            {items.map((item, idx) => (
              <li
                key={String(
                  (item.sipTrunkId as string | undefined) ??
                    (item.sipDispatchRuleId as string | undefined) ??
                    idx,
                )}
                className="rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-sm"
              >
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-muted-foreground">
                  {JSON.stringify(item, null, 2)}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
