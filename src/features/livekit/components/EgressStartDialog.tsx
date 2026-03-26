"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { RHFInput } from "@/components/form/rhf-input";
import { RHFSelect } from "@/components/form/rhf-select";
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

const formSchema = z.object({
  roomName: z.string().min(1, "Room name is required").max(500),
  filepath: z.string().min(1, "File path is required").max(2000),
  fileType: z.enum(["DEFAULT_FILETYPE", "MP4", "OGG", "MP3"]),
  layout: z.string().max(200).optional(),
  audioOnly: z.enum(["false", "true"]),
  videoOnly: z.enum(["false", "true"]),
});

type FormValues = z.infer<typeof formSchema>;

const defaults: FormValues = {
  roomName: "",
  filepath: "",
  fileType: "MP4",
  layout: "",
  audioOnly: "false",
  videoOnly: "false",
};

interface EgressStartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EgressStartDialog({ open, onOpenChange }: EgressStartDialogProps) {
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
      livekitService.startRoomCompositeEgress({
        roomName: v.roomName,
        filepath: v.filepath,
        fileType: v.fileType,
        layout: v.layout?.trim() || undefined,
        audioOnly: v.audioOnly === "true",
        videoOnly: v.videoOnly === "true",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.livekit.egress });
      toast.success("Egress started");
      methods.reset(defaults);
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(90vh,720px)] overflow-y-auto sm:max-w-lg" showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>Start room composite egress</DialogTitle>
          <DialogDescription>
            Records the room composite to a file on the egress worker (path must be writable there). See
            LiveKit egress docs for cloud uploads (S3, etc.).
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...methods}>
          <form id="egress-start-form" className="flex flex-col gap-4" onSubmit={methods.handleSubmit((v) => mutate(v))}>
            <RHFInput name="roomName" label="Room name" description="Active room to record." required />
            <RHFInput
              name="filepath"
              label="Output filepath"
              description="Destination on the egress service filesystem."
              placeholder="/out/{room_name}-{time}.mp4"
              required
            />
            <RHFSelect
              name="fileType"
              label="Container"
              options={[
                { value: "MP4", label: "MP4" },
                { value: "OGG", label: "OGG" },
                { value: "MP3", label: "MP3" },
                { value: "DEFAULT_FILETYPE", label: "Default" },
              ]}
              placeholder="MP4"
            />
            <RHFInput name="layout" label="Layout" description="Optional egress layout name." placeholder="grid" />
            <RHFSelect
              name="audioOnly"
              label="Audio only"
              options={[
                { value: "false", label: "No" },
                { value: "true", label: "Yes" },
              ]}
            />
            <RHFSelect
              name="videoOnly"
              label="Video only"
              options={[
                { value: "false", label: "No" },
                { value: "true", label: "Yes" },
              ]}
            />
          </form>
        </FormProvider>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="egress-start-form" disabled={isPending}>
            {isPending ? "Starting…" : "Start egress"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
