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

const schema = z.object({
  metadata: z.string().max(8000),
});

type FormValues = z.infer<typeof schema>;

interface RoomMetadataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomName: string | null;
  initialMetadata?: string;
}

export function RoomMetadataDialog({
  open,
  onOpenChange,
  roomName,
  initialMetadata = "",
}: RoomMetadataDialogProps) {
  const queryClient = useQueryClient();
  const methods = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { metadata: initialMetadata },
  });

  useEffect(() => {
    if (open && roomName) {
      methods.reset({ metadata: initialMetadata ?? "" });
    }
  }, [open, roomName, initialMetadata, methods]);

  const { mutate, isPending } = useMutation({
    mutationFn: (v: FormValues) => {
      if (!roomName) throw new Error("No room selected");
      return livekitService.updateRoomMetadata(roomName, v.metadata);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.rooms });
      toast.success("Metadata updated");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>Room metadata</DialogTitle>
          <DialogDescription>
            {roomName ? (
              <span className="font-mono text-xs text-muted-foreground">{roomName}</span>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        {roomName ? (
          <FormProvider {...methods}>
            <form id="room-metadata-form" className="flex flex-col gap-4" onSubmit={methods.handleSubmit((v) => mutate(v))}>
              <RHFInput name="metadata" label="Metadata" description="Replaces room metadata." placeholder="{}" />
            </form>
          </FormProvider>
        ) : null}
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="room-metadata-form" disabled={isPending || !roomName}>
            {isPending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
