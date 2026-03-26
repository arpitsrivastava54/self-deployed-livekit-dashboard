"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { RHFInput } from "@/components/form/rhf-input";
import { RHFSelect } from "@/components/form/rhf-select";
import { RHFTextarea } from "@/components/form/rhf-textarea";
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

const MANUAL_DIRECTORY_VALUE = "__manual__";

const formSchema = z.object({
  directoryEntryId: z.string().optional(),
  name: z.string().min(1, "Display name is required").max(200),
  address: z.string().min(1, "SIP server host:port is required").max(500),
  numbersRaw: z.string(),
  metadata: z.string().max(4000).optional(),
  authUsername: z.string().max(200).optional(),
  authPassword: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  directoryEntryId: "",
  name: "",
  address: "",
  numbersRaw: "",
  metadata: "",
  authUsername: "",
  authPassword: "",
};

interface OutboundTrunkCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OutboundTrunkCreateDialog({ open, onOpenChange }: OutboundTrunkCreateDialogProps) {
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

  const directoryOptions = useMemo(() => {
    const fromDb = phoneRows.map((r) => ({
      value: r.id,
      label: `${r.number} (${r.username})`,
    }));
    return [
      ...fromDb,
      { value: MANUAL_DIRECTORY_VALUE, label: "Enter number & credentials manually" },
    ];
  }, [phoneRows]);

  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const { watch, setValue, setError, clearErrors, handleSubmit, reset } = methods;
  const directoryEntryId = watch("directoryEntryId");

  useEffect(() => {
    clearErrors(["directoryEntryId", "numbersRaw"]);
  }, [directoryEntryId, clearErrors]);

  useEffect(() => {
    if (open) {
      reset(defaultValues);
    }
  }, [open, reset]);

  useEffect(() => {
    if (!open) return;
    if (phonesError) {
      toast.error(phonesErr instanceof Error ? phonesErr.message : "Could not load phone directory");
    }
  }, [open, phonesError, phonesErr]);

  useEffect(() => {
    if (!open) return;
    if (!directoryEntryId || directoryEntryId === MANUAL_DIRECTORY_VALUE) {
      if (directoryEntryId === MANUAL_DIRECTORY_VALUE) {
        setValue("numbersRaw", "");
        setValue("authUsername", "");
        setValue("authPassword", "");
      }
      return;
    }
    const row = phoneRows.find((r) => r.id === directoryEntryId);
    if (row) {
      setValue("numbersRaw", row.number, { shouldValidate: true });
      setValue("authUsername", row.username, { shouldValidate: true });
      setValue("authPassword", row.password, { shouldValidate: true });
    }
  }, [directoryEntryId, phoneRows, open, setValue]);

  const { mutate: createTrunk, isPending } = useMutation({
    mutationFn: (values: FormValues) => {
      const numbers = values.numbersRaw
        .split(/[\n,]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      return livekitService.createOutboundTrunk({
        name: values.name,
        address: values.address,
        numbers,
        metadata: values.metadata || undefined,
        authUsername: values.authUsername || undefined,
        authPassword: values.authPassword || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.outboundTrunks });
      toast.success("Outbound trunk created");
      reset(defaultValues);
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const hasDirectory = phoneRows.length > 0 && !phonesError;
  const useDirectoryPick =
    hasDirectory && directoryEntryId && directoryEntryId !== MANUAL_DIRECTORY_VALUE;
  const showManualNumberAuth =
    !hasDirectory || phonesError || directoryEntryId === MANUAL_DIRECTORY_VALUE;

  const parseNumbers = (raw: string) =>
    raw
      .split(/[\n,]+/)
      .map((x) => x.trim())
      .filter(Boolean);

  const onValidSubmit = (v: FormValues) => {
    const nums = parseNumbers(v.numbersRaw);
    const dirId = v.directoryEntryId?.trim() ?? "";

    if (hasDirectory) {
      if (!dirId) {
        setError("directoryEntryId", {
          type: "manual",
          message: "Select a saved number or choose manual entry.",
        });
        return;
      }
      if (dirId === MANUAL_DIRECTORY_VALUE) {
        if (nums.length === 0) {
          setError("numbersRaw", {
            type: "manual",
            message: "Add at least one valid phone number.",
          });
          return;
        }
      } else if (nums.length === 0) {
        setError("directoryEntryId", {
          type: "manual",
          message: "Could not apply this directory entry; try again.",
        });
        return;
      }
    } else if (nums.length === 0) {
      setError("numbersRaw", {
        type: "manual",
        message: "Add at least one valid phone number.",
      });
      return;
    }

    createTrunk(v);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[min(90vh,720px)] overflow-y-auto sm:max-w-lg"
        showCloseButton={!isPending}
      >
        <DialogHeader>
          <DialogTitle>Create outbound trunk</DialogTitle>
          <DialogDescription>
            Dial out via your SIP provider. If you saved numbers under{" "}
            <Link href="/livekit/phone-numbers" className="font-medium underline underline-offset-4">
              Phone numbers
            </Link>
            , pick one here — caller ID and SIP username/password are sent to LiveKit automatically.
          </DialogDescription>
        </DialogHeader>

        {open && phonesLoading && (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}

        <FormProvider {...methods}>
          <form
            id="create-outbound-trunk-form"
            className="flex flex-col gap-4"
            onSubmit={handleSubmit(onValidSubmit)}
          >
            <RHFInput
              name="name"
              label="Trunk display name"
              description="Shown in LiveKit lists (e.g. Telnyx production)."
              placeholder="e.g. Outbound primary"
              required
            />
            <RHFInput
              name="address"
              label="SIP server address"
              description="Hostname and port your provider gives for outbound SIP."
              placeholder="sip.telnyx.com:5060"
              required
            />

            {hasDirectory && (
              <RHFSelect
                name="directoryEntryId"
                label="Phone number (directory)"
                description="Uses the number, username, and password stored on the Phone numbers page."
                placeholder="Select a saved number…"
                options={directoryOptions}
                required
                disabled={phonesLoading}
              />
            )}

            {!hasDirectory && !phonesLoading && (
              <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                No saved numbers yet. Add them under{" "}
                <Link href="/livekit/phone-numbers" className="font-medium text-foreground underline">
                  Phone numbers
                </Link>{" "}
                to select here, or enter caller ID and SIP credentials below.
              </p>
            )}

            {useDirectoryPick && (
              <p className="text-xs text-muted-foreground">
                Caller ID and SIP credentials for this trunk are taken from your directory entry (sent to LiveKit
                on create; not shown in this form).
              </p>
            )}

            {showManualNumberAuth && !phonesLoading && (
              <>
                <RHFTextarea
                  name="numbersRaw"
                  label="Caller ID numbers"
                  description="E.164. Comma or newline separated."
                  placeholder="+15551234567"
                  required={showManualNumberAuth}
                  rows={4}
                />
                <RHFInput
                  name="authUsername"
                  label="SIP auth username"
                  description="Provider credentials, if required."
                  placeholder="username"
                />
                <RHFInput
                  name="authPassword"
                  label="SIP auth password"
                  description="Sent to LiveKit only."
                  type="password"
                  placeholder="••••••••"
                />
              </>
            )}

            <RHFInput
              name="metadata"
              label="Metadata"
              description="Note or JSON string for operators."
              placeholder="JSON or note"
            />
          </form>
        </FormProvider>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="create-outbound-trunk-form" disabled={isPending || phonesLoading}>
            {isPending ? "Creating…" : "Create outbound trunk"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
