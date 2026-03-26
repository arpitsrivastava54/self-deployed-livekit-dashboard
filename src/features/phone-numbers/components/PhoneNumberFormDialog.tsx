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

import { phoneNumberService } from "../services/phone-number.service";

const formSchema = z.object({
  number: z.string().min(1, "Number is required").max(64),
  username: z.string().min(1, "Username is required").max(256),
  password: z.string().min(1, "Password is required").max(512),
});

export type PhoneNumberFormValues = z.infer<typeof formSchema>;

const emptyValues: PhoneNumberFormValues = {
  number: "",
  username: "",
  password: "",
};

interface PhoneNumberFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingId: string | null;
  initialValues?: PhoneNumberFormValues;
}

export function PhoneNumberFormDialog({
  open,
  onOpenChange,
  editingId,
  initialValues,
}: PhoneNumberFormDialogProps) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(editingId);

  const methods = useForm<PhoneNumberFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (open) {
      methods.reset(initialValues ?? emptyValues);
    }
  }, [open, initialValues, methods]);

  const { mutate: submitEntry, isPending } = useMutation({
    mutationFn: async (values: PhoneNumberFormValues) => {
      const payload = {
        number: values.number.trim(),
        username: values.username.trim(),
        password: values.password,
      };
      if (editingId) {
        return phoneNumberService.update(editingId, payload);
      }
      return phoneNumberService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.phoneNumbers.list });
      toast.success(isEdit ? "Updated" : "Saved");
      methods.reset(emptyValues);
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit phone number" : "Add phone number"}</DialogTitle>
          <DialogDescription>
            E.164 recommended for <span className="font-mono">number</span>. These credentials are stored in
            MongoDB and can be picked when you create a LiveKit <span className="font-medium">outbound trunk</span>
            — only the number is selected there; username and password are applied automatically.
          </DialogDescription>
        </DialogHeader>

        <FormProvider {...methods}>
          <form
            id="phone-number-form"
            className="flex flex-col gap-4"
            onSubmit={methods.handleSubmit((v) => submitEntry(v))}
          >
            <RHFInput
              name="number"
              label="Phone number"
              description="E.164 format, e.g. +15551234567."
              placeholder="+15551234567"
              required
            />
            <RHFInput
              name="username"
              label="Username"
              description="SIP auth username for this line."
              placeholder="sip-user or account id"
              required
            />
            <RHFInput
              name="password"
              label="Password"
              description="Stored in MongoDB; restrict database access in production."
              type="password"
              placeholder="••••••••"
              required
            />
          </form>
        </FormProvider>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="phone-number-form" disabled={isPending}>
            {isPending ? "Saving…" : isEdit ? "Update" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
