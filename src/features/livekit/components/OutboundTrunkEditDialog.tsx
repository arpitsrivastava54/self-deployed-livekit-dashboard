"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { RHFInput } from "@/components/form/rhf-input";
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
import { queryKeys } from "@/constants/queryKeys";

import type { OutboundTrunkListItem } from "../types/livekit.types";
import { livekitService } from "../services/livekit.service";

const formSchema = z
  .object({
    name: z.string().min(1, "Display name is required").max(200),
    address: z.string().min(1, "SIP server host:port is required").max(500),
    numbersRaw: z.string().min(1, "Add at least one number"),
    metadata: z.string().max(4000).optional(),
    authUsername: z.string().max(200).optional(),
    authPassword: z.string().max(500).optional(),
  })
  .superRefine((val, ctx) => {
    const nums = val.numbersRaw
      .split(/[\n,]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (nums.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Add at least one valid phone number",
        path: ["numbersRaw"],
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

interface OutboundTrunkEditDialogProps {
  trunk: OutboundTrunkListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OutboundTrunkEditDialog({ trunk, open, onOpenChange }: OutboundTrunkEditDialogProps) {
  const queryClient = useQueryClient();
  const sipTrunkId = trunk?.sipTrunkId ?? "";

  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      address: "",
      numbersRaw: "",
      metadata: "",
      authUsername: "",
      authPassword: "",
    },
  });

  useEffect(() => {
    if (!open || !trunk) return;
    methods.reset({
      name: trunk.name ?? "",
      address: trunk.address ?? "",
      numbersRaw: Array.isArray(trunk.numbers) ? trunk.numbers.join("\n") : "",
      metadata: trunk.metadata ?? "",
      authUsername: trunk.authUsername ?? "",
      authPassword: "",
    });
  }, [open, trunk, methods]);

  const { mutate: saveTrunk, isPending: isSaving } = useMutation({
    mutationFn: (values: FormValues) => {
      const numbers = values.numbersRaw
        .split(/[\n,]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      return livekitService.updateOutboundTrunk(sipTrunkId, {
        name: values.name,
        address: values.address,
        numbers,
        metadata: values.metadata?.trim() ? values.metadata : undefined,
        authUsername: values.authUsername?.trim() ? values.authUsername : undefined,
        authPassword: values.authPassword?.trim() ? values.authPassword : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.outboundTrunks });
      toast.success("Outbound trunk updated");
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const { mutate: removeTrunk, isPending: isDeleting } = useMutation({
    mutationFn: () => livekitService.deleteOutboundTrunk(sipTrunkId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.outboundTrunks });
      toast.success("Outbound trunk deleted");
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const busy = isSaving || isDeleting;

  const handleDelete = () => {
    if (
      !sipTrunkId ||
      !window.confirm("Delete this outbound trunk? This cannot be undone.")
    ) {
      return;
    }
    removeTrunk();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[min(90vh,720px)] overflow-y-auto sm:max-w-lg"
        showCloseButton={!busy}
      >
        <DialogHeader>
          <DialogTitle>Edit outbound trunk</DialogTitle>
          <DialogDescription>
            Changes are sent to LiveKit. Leave password empty to keep the current credentials.
            {sipTrunkId ? (
              <span className="mt-2 block font-mono text-xs text-muted-foreground">
                ID: {sipTrunkId}
              </span>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        {trunk && sipTrunkId ? (
          <FormProvider {...methods}>
            <form
              id="edit-outbound-trunk-form"
              className="flex flex-col gap-4"
              onSubmit={methods.handleSubmit((v) => saveTrunk(v))}
            >
              <RHFInput
                name="name"
                label="Trunk display name"
                description="Shown in LiveKit lists."
                placeholder="e.g. Outbound primary"
                required
              />
              <RHFInput
                name="address"
                label="SIP server address"
                description="Provider SIP edge host:port."
                placeholder="sip.telnyx.com:5060"
                required
              />
              <RHFTextarea
                name="numbersRaw"
                label="Caller ID numbers"
                description="E.164. Comma or newline separated."
                placeholder={"+15551234567"}
                required
                rows={4}
              />
              <RHFInput
                name="metadata"
                label="Metadata"
                description="Opaque string on the trunk."
                placeholder="JSON or note"
              />
              <RHFInput
                name="authUsername"
                label="SIP auth username"
                description="Digest auth user, if required."
                placeholder="username"
              />
              <RHFInput
                name="authPassword"
                label="SIP auth password"
                description="Leave blank to keep the existing password."
                type="password"
                placeholder="••••••••"
              />
            </form>
          </FormProvider>
        ) : null}

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="destructive"
            disabled={busy || !sipTrunkId}
            onClick={handleDelete}
          >
            {isDeleting ? "Deleting…" : "Delete trunk"}
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-outbound-trunk-form"
              disabled={busy || !sipTrunkId}
            >
              {isSaving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
