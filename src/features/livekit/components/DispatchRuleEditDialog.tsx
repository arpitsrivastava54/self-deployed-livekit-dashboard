"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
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
import { queryKeys } from "@/constants/queryKeys";

import { livekitService } from "../services/livekit.service";
import type { DispatchRuleListItem } from "../types/livekit.types";

const formSchema = z.object({
  name: z.string().min(1, "Rule name is required").max(200),
  metadata: z.string().max(4000).optional(),
  inboundTrunkId: z.string().min(1, "Inbound trunk is required"),
});

type FormValues = z.infer<typeof formSchema>;

interface DispatchRuleEditDialogProps {
  rule: DispatchRuleListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DispatchRuleEditDialog({ rule, open, onOpenChange }: DispatchRuleEditDialogProps) {
  const queryClient = useQueryClient();
  const sipDispatchRuleId = rule?.sipDispatchRuleId ?? "";
  const { data: inboundTrunks, isLoading: inboundLoading } = useQuery({
    queryKey: queryKeys.livekit.inboundTrunks,
    queryFn: () => livekitService.listInboundTrunks(),
    enabled: open,
  });

  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      metadata: "",
      inboundTrunkId: "",
    },
  });

  useEffect(() => {
    if (!open || !rule) return;
    methods.reset({
      name: rule.name ?? "",
      metadata: rule.metadata ?? "",
      inboundTrunkId: Array.isArray(rule.trunkIds) && rule.trunkIds[0] ? String(rule.trunkIds[0]) : "",
    });
  }, [open, rule, methods]);

  const { mutate: saveRule, isPending: isSaving } = useMutation({
    mutationFn: (values: FormValues) =>
      livekitService.updateDispatchRule(sipDispatchRuleId, {
        name: values.name.trim(),
        metadata: values.metadata?.trim() ? values.metadata : "",
        trunkIds: [values.inboundTrunkId],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.dispatchRules });
      toast.success("Dispatch rule updated");
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const { mutate: removeRule, isPending: isDeleting } = useMutation({
    mutationFn: () => livekitService.deleteDispatchRule(sipDispatchRuleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.dispatchRules });
      toast.success("Dispatch rule deleted");
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const busy = isSaving || isDeleting;

  const handleDelete = () => {
    if (
      !sipDispatchRuleId ||
      !window.confirm("Delete this dispatch rule? This cannot be undone.")
    ) {
      return;
    }
    removeRule();
  };

  const inboundOptions = (inboundTrunks ?? []).flatMap((item) => {
    const trunkId = typeof item.sipTrunkId === "string" ? item.sipTrunkId : "";
    if (!trunkId) return [];
    const trunkName =
      typeof item.name === "string" && item.name.trim().length > 0 ? item.name.trim() : trunkId;
    return [{ value: trunkId, label: `${trunkName} (${trunkId})` }];
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(90vh,720px)] overflow-y-auto sm:max-w-lg" showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>Edit dispatch rule</DialogTitle>
          <DialogDescription>
            Update dispatch rule details.
            {sipDispatchRuleId ? (
              <span className="mt-2 block font-mono text-xs text-muted-foreground">ID: {sipDispatchRuleId}</span>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        {rule && sipDispatchRuleId ? (
          <FormProvider {...methods}>
            <form
              id="edit-dispatch-rule-form"
              className="flex flex-col gap-4"
              onSubmit={methods.handleSubmit((v) => saveRule(v))}
            >
              <RHFInput name="name" label="Rule name" description="Shown in LiveKit lists." required />
              <RHFSelect
                name="inboundTrunkId"
                label="Inbound trunk"
                description="Change trunk mapping for this rule."
                placeholder={inboundLoading ? "Loading inbound trunks..." : "Choose inbound trunk"}
                options={inboundOptions}
                required
                disabled={inboundLoading}
              />
              <RHFTextarea
                name="metadata"
                label="Metadata"
                description="Opaque string stored on the rule."
                placeholder="JSON or note"
                rows={3}
              />
            </form>
          </FormProvider>
        ) : null}

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
          <Button type="button" variant="destructive" disabled={busy || !sipDispatchRuleId} onClick={handleDelete}>
            {isDeleting ? "Deleting…" : "Delete rule"}
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-dispatch-rule-form" disabled={busy || !sipDispatchRuleId}>
              {isSaving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
