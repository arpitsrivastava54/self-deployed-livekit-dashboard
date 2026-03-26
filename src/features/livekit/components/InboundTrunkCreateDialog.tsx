"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { RHFInput } from "@/components/form/rhf-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/constants/queryKeys";
import { phoneNumberService } from "@/features/phone-numbers/services/phone-number.service";

import { livekitService } from "../services/livekit.service";

const formSchema = z.object({
  name: z.string().min(1, "Display name is required").max(200),
  numbers: z.array(z.string().min(1)).min(1, "Select at least one phone number"),
  metadata: z.string().max(4000).optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: "",
  numbers: [],
  metadata: "",
};

interface InboundTrunkCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InboundTrunkCreateDialog({ open, onOpenChange }: InboundTrunkCreateDialogProps) {
  const queryClient = useQueryClient();
  const {
    data: phoneRows = [],
    isLoading: phonesLoading,
    isError: phonesError,
    error: phonesErr,
  } = useQuery({
    queryKey: queryKeys.phoneNumbers.list,
    queryFn: () => phoneNumberService.list(),
    enabled: open,
  });

  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) {
      methods.reset(defaultValues);
    }
  }, [open, methods]);

  useEffect(() => {
    if (!open) return;
    if (phonesError) {
      toast.error(phonesErr instanceof Error ? phonesErr.message : "Could not load phone numbers");
    }
  }, [open, phonesError, phonesErr]);

  const { mutate: createTrunk, isPending } = useMutation({
    mutationFn: (values: FormValues) => {
      return livekitService.createInboundTrunk({
        name: values.name,
        numbers: values.numbers,
        metadata: values.metadata || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.inboundTrunks });
      toast.success("Inbound trunk created");
      methods.reset(defaultValues);
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[min(90vh,720px)] overflow-y-auto sm:max-w-lg"
        showCloseButton={!isPending}
      >
        <DialogHeader>
          <DialogTitle>Create inbound trunk</DialogTitle>
          <DialogDescription>
            Accept inbound PSTN/SIP calls into LiveKit. Select one or more saved numbers from Phone numbers.
          </DialogDescription>
        </DialogHeader>

        {open && phonesLoading && (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}

        <FormProvider {...methods}>
          <form
            id="create-inbound-trunk-form"
            className="flex flex-col gap-4"
            onSubmit={methods.handleSubmit((v) => createTrunk(v))}
          >
            <RHFInput
              name="name"
              label="Trunk display name"
              description="Friendly label in LiveKit (e.g. Main support line)."
              placeholder="e.g. Mindspirit inbound"
              required
            />
            <Controller
              name="numbers"
              control={methods.control}
              render={({ field, fieldState }) => (
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium">
                    Phone numbers
                    <span className="ml-1 text-destructive">*</span>
                  </label>
                  <p className="text-sm text-muted-foreground">
                    Numbers are loaded from Phone numbers. Select one or more.
                  </p>
                  {!phonesLoading && phoneRows.length === 0 && (
                    <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      No saved numbers found. Please add numbers in Phone numbers first.
                    </p>
                  )}
                  {!phonesLoading && phoneRows.length > 0 && (
                    <div className="max-h-44 space-y-2 overflow-y-auto rounded-md border p-3">
                      {phoneRows.map((row) => {
                        const checked = field.value.includes(row.number);
                        return (
                          <label key={row.id} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="h-4 w-4"
                              checked={checked}
                              onChange={(e) => {
                                const current = field.value ?? [];
                                if (e.target.checked) {
                                  field.onChange([...current, row.number]);
                                  return;
                                }
                                field.onChange(current.filter((n) => n !== row.number));
                              }}
                            />
                            <span>{row.number}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                  {fieldState.error?.message && (
                    <p className="text-xs text-destructive">{fieldState.error.message}</p>
                  )}
                </div>
              )}
            />
            <RHFInput
              name="metadata"
              label="Metadata"
              description="Opaque string stored on the trunk."
              placeholder="JSON or note"
            />
          </form>
        </FormProvider>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-inbound-trunk-form"
            disabled={isPending || phonesLoading || phoneRows.length === 0}
          >
            {isPending ? "Creating…" : "Create inbound trunk"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
