"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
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
import { queryKeys } from "@/constants/queryKeys";

import { livekitService } from "../services/livekit.service";

function optionalInt(s?: string): number | undefined {
  if (s === undefined || !String(s).trim()) return undefined;
  const n = Number.parseInt(String(s), 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function optionalMaxParticipants(s?: string): number | undefined {
  const n = optionalInt(s);
  if (n === undefined || n < 1) return undefined;
  return n;
}

const formSchema = z.object({
  name: z.string().min(1, "Room name is required").max(500),
  emptyTimeout: z.string().max(20).optional(),
  departureTimeout: z.string().max(20).optional(),
  maxParticipants: z.string().max(20).optional(),
  metadata: z.string().max(8000).optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaults: FormValues = {
  name: "",
  emptyTimeout: "",
  departureTimeout: "",
  maxParticipants: "",
  metadata: "",
};

interface RoomCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RoomCreateDialog({ open, onOpenChange }: RoomCreateDialogProps) {
  const queryClient = useQueryClient();
  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    if (open) methods.reset(defaults);
  }, [open, methods]);

  const { mutate, isPending } = useMutation({
    mutationFn: (v: FormValues) =>
      livekitService.createRoom({
        name: v.name,
        emptyTimeout: optionalInt(v.emptyTimeout),
        departureTimeout: optionalInt(v.departureTimeout),
        maxParticipants: optionalMaxParticipants(v.maxParticipants),
        metadata: v.metadata?.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.rooms });
      toast.success("Room created");
      methods.reset(defaults);
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(90vh,640px)] overflow-y-auto sm:max-w-md" showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>Create room</DialogTitle>
          <DialogDescription>
            Pre-provision a room with limits and metadata. Rooms also spawn when the first participant
            joins.
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...methods}>
          <form id="create-room-form" className="flex flex-col gap-4" onSubmit={methods.handleSubmit((v) => mutate(v))}>
            <RHFInput name="name" label="Room name" description="Unique room identifier." placeholder="support" required />
            <RHFInput
              name="emptyTimeout"
              label="Empty timeout (seconds)"
              description="Seconds to keep the room open before anyone joins."
              placeholder="300"
            />
            <RHFInput
              name="departureTimeout"
              label="Departure timeout (seconds)"
              description="Grace period after the last participant leaves."
              placeholder="20"
            />
            <RHFInput
              name="maxParticipants"
              label="Max participants"
              description="Cap concurrent participants."
              placeholder="50"
            />
            <RHFInput name="metadata" label="Metadata" description="Opaque string on the room." placeholder="JSON or note" />
          </form>
        </FormProvider>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="create-room-form" disabled={isPending}>
            {isPending ? "Creating…" : "Create room"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
