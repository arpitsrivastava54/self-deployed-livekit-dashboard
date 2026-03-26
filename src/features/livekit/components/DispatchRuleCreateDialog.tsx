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
import type { InboundTrunkListItem } from "../types/livekit.types";

const formSchema = z
  .object({
    ruleType: z.literal("individual"),
    roomPrefix: z.string().max(500).optional(),
    agentName: z.string().min(1, "Agent name is required").max(200),
    name: z.string().min(1, "Rule name is required").max(200),
    metadata: z.string().max(4000).optional(),
    inboundTrunkId: z.string().min(1, "Inbound trunk is required"),
    hidePhoneNumber: z.enum(["default", "true", "false"]),
  })
  .superRefine((data, ctx) => {
    if (!data.roomPrefix?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Room prefix is required for individual routing",
        path: ["roomPrefix"],
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  ruleType: "individual",
  roomPrefix: "",
  agentName: "",
  name: "",
  metadata: "",
  inboundTrunkId: "",
  hidePhoneNumber: "default",
};

interface DispatchRuleCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface DispatchRuleFormFieldsProps {
  inboundOptions: { value: string; label: string }[];
  inboundLoading: boolean;
}

function DispatchRuleFormFields({ inboundOptions, inboundLoading }: DispatchRuleFormFieldsProps) {
  return (
    <>
      <RHFInput
        name="name"
        label="Rule display name"
        description="Label in LiveKit."
        placeholder="e.g. Main DID rule"
        required={true}
      />
      <RHFInput
        name="roomPrefix"
        label="Room prefix"
        description="LiveKit builds room names like prefix + caller id."
        placeholder="e.g. call-"
        required
      />
      <RHFInput
        name="agentName"
        label="Agent name"
        description="LiveKit agent dispatch name for this rule."
        placeholder="e.g. sales-agent"
        required
      />

      <RHFTextarea
        name="metadata"
        label="Metadata"
        description="String stored on the rule."
        placeholder="Note or JSON"
        rows={2}
      />
      <RHFSelect
        name="inboundTrunkId"
        label="Inbound trunk"
        description="Select one inbound trunk for this dispatch rule."
        placeholder={inboundLoading ? "Loading inbound trunks..." : "Choose inbound trunk"}
        required
        disabled={inboundLoading}
        options={inboundOptions}
      />
      <RHFSelect
        name="hidePhoneNumber"
        label="Hide phone number"
        description="Privacy setting for participant attributes."
        placeholder="Choose"
        options={[
          { value: "default", label: "Server default" },
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ]}
      />
    </>
  );
}

export function DispatchRuleCreateDialog({ open, onOpenChange }: DispatchRuleCreateDialogProps) {
  const queryClient = useQueryClient();
  const {
    data: inboundTrunks,
    isLoading: inboundLoading,
    isError: inboundError,
  } = useQuery({
    queryKey: queryKeys.livekit.inboundTrunks,
    queryFn: () => livekitService.listInboundTrunks(),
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

  const { mutate: createRule, isPending } = useMutation({
    mutationFn: (values: FormValues) => {
      return livekitService.createDispatchRule({
        ruleType: values.ruleType,
        roomPrefix: values.roomPrefix?.trim() || undefined,
        agentName: values.agentName.trim(),
        name: values.name || undefined,
        metadata: values.metadata || undefined,
        trunkIds: [values.inboundTrunkId],
        hidePhoneNumber:
          values.hidePhoneNumber === "true"
            ? true
            : values.hidePhoneNumber === "false"
              ? false
              : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.dispatchRules });
      toast.success("Dispatch rule created");
      methods.reset(defaultValues);
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const inboundOptions = ((inboundTrunks ?? []) as InboundTrunkListItem[]).flatMap((item) => {
    const trunkId = typeof item.sipTrunkId === "string" ? item.sipTrunkId : "";
    if (!trunkId) return [];
    const trunkName =
      typeof item.name === "string" && item.name.trim().length > 0 ? item.name.trim() : trunkId;
    return [{ value: trunkId, label: `${trunkName} (${trunkId})` }];
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[min(90vh,720px)] overflow-y-auto sm:max-w-lg"
        showCloseButton={!isPending}
      >
        <DialogHeader>
          <DialogTitle>Create dispatch rule</DialogTitle>
          <DialogDescription>
            Maps inbound SIP calls to LiveKit rooms using a room prefix.
          </DialogDescription>
          {inboundError && (
            <p className="text-sm text-destructive">Could not load inbound trunks. Please try again.</p>
          )}
        </DialogHeader>

        <FormProvider {...methods}>
          <form
            id="create-dispatch-rule-form"
            className="flex flex-col gap-4"
            onSubmit={methods.handleSubmit((v) => createRule(v))}
          >
            <DispatchRuleFormFields inboundOptions={inboundOptions} inboundLoading={inboundLoading} />
          </form>
        </FormProvider>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="create-dispatch-rule-form" disabled={isPending}>
            {isPending ? "Creating…" : "Create dispatch rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
