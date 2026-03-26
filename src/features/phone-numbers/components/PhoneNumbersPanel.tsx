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

import { PhoneNumberFormDialog, type PhoneNumberFormValues } from "./PhoneNumberFormDialog";
import { phoneNumberService } from "../services/phone-number.service";
import type { PhoneNumberRow } from "../types/phone-number.types";

function maskSecret(value: string) {
  if (value.length <= 2) return "••";
  return `${value.slice(0, 1)}${"•".repeat(Math.min(value.length - 2, 8))}${value.slice(-1)}`;
}

const emptyForm: PhoneNumberFormValues = {
  number: "",
  username: "",
  password: "",
};

export function PhoneNumbersPanel() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formInitial, setFormInitial] = useState<PhoneNumberFormValues>(emptyForm);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.phoneNumbers.list,
    queryFn: () => phoneNumberService.list(),
  });

  const { mutate: remove } = useMutation({
    mutationFn: (id: string) => phoneNumberService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.phoneNumbers.list });
      toast.success("Deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const rows = data ?? [];

  const openCreate = () => {
    setEditingId(null);
    setFormInitial(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (row: PhoneNumberRow) => {
    setEditingId(row.id);
    setFormInitial({
      number: row.number,
      username: row.username,
      password: row.password,
    });
    setDialogOpen(true);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingId(null);
      setFormInitial(emptyForm);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Phone numbers</h1>
        <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
          Save each line&apos;s number, SIP username, and password here (MongoDB). When you create an{" "}
          <span className="font-medium text-foreground">outbound trunk</span> under LiveKit, you only select one
          of these numbers — credentials are sent to LiveKit automatically. Keep your cluster and{" "}
          <span className="font-mono text-xs">MONGODB_URI</span> private.
        </p>
      </div>

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="flex flex-col gap-4 space-y-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-lg">Directory</CardTitle>
            <CardDescription>All records from the PhoneNumber collection.</CardDescription>
          </div>
          <Button type="button" className="shrink-0" onClick={openCreate}>
            Add phone number
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="space-y-2 p-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}
          {isError && (
            <p className="text-sm text-destructive">
              {error.message}{" "}
              <Button variant="link" className="h-auto p-0" onClick={() => void refetch()}>
                Retry
              </Button>
            </p>
          )}
          {!isLoading && !isError && rows.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No phone numbers yet. Use <span className="font-medium text-foreground">Add phone number</span>.
            </p>
          )}
          {!isLoading && !isError && rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Password</TableHead>
                  <TableHead className="w-[140px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-xs">{row.number}</TableCell>
                    <TableCell>{row.username}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {maskSecret(row.password)}
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      <Button type="button" variant="secondary" size="sm" onClick={() => openEdit(row)}>
                        Edit
                      </Button>
                      <Button type="button" variant="destructive" size="sm" onClick={() => remove(row.id)}>
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <PhoneNumberFormDialog
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        editingId={editingId}
        initialValues={formInitial}
      />
    </div>
  );
}
