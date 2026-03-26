"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm, FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { RHFInput } from "@/components/form/rhf-input";
import { RHFSelect } from "@/components/form/rhf-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { livekitService } from "../services/livekit.service";

const formSchema = z.object({
  identity: z.string().min(1, "Identity is required").max(200),
  room: z.string().min(1, "Room is required").max(200),
  canPublish: z.enum(["true", "false"]),
  canSubscribe: z.enum(["true", "false"]),
  ttl: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function TokenPanel() {
  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      identity: "",
      room: "",
      canPublish: "true",
      canSubscribe: "true",
      ttl: "",
    },
  });

  const { mutate: mint, isPending, data, reset: resetMint } = useMutation({
    mutationFn: (values: FormValues) =>
      livekitService.mintToken({
        identity: values.identity.trim(),
        room: values.room.trim(),
        canPublish: values.canPublish !== "false",
        canSubscribe: values.canSubscribe !== "false",
        ttl: values.ttl?.trim() ? values.ttl.trim() : undefined,
      }),
    onSuccess: () => {
      toast.success("Access token generated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <FormProvider {...methods}>
        <form
          onSubmit={methods.handleSubmit((v) => mint(v))}
          className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 shadow-sm"
        >
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Generate access token</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Creates a JWT for a participant to join a room using the LiveKit client SDKs. Tokens
              are minted with your server API key — never share the secret.
            </p>
          </div>
          <RHFInput
            name="identity"
            label="Participant identity"
            description="Stable id for this user/device (maps to LocalParticipant.identity)."
            placeholder="e.g. agent-1 or user-42"
            required
          />
          <RHFInput
            name="room"
            label="Room name"
            description="Room the participant may join. The room is created on first connect if needed."
            placeholder="e.g. support-queue"
            required
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <RHFSelect
              name="canPublish"
              label="Can publish"
              description="Allow publishing local audio/video tracks."
              placeholder="Select"
              required
              options={[
                { value: "true", label: "Yes" },
                { value: "false", label: "No" },
              ]}
            />
            <RHFSelect
              name="canSubscribe"
              label="Can subscribe"
              description="Allow receiving remote participants’ tracks."
              placeholder="Select"
              required
              options={[
                { value: "true", label: "Yes" },
                { value: "false", label: "No" },
              ]}
            />
          </div>
          <RHFInput
            name="ttl"
            label="Time to live"
            description="Optional. Number (seconds) or duration string (e.g. 6h, 30m). Default is server default (often 6h)."
            placeholder="e.g. 3600 or 6h"
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Generating…" : "Generate token"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetMint();
                methods.reset();
              }}
            >
              Clear form
            </Button>
          </div>
        </form>
      </FormProvider>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Latest token</CardTitle>
          <CardDescription>
            Copy this JWT into test clients or your app. Treat it like a short-lived password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data?.token ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-xs font-medium text-muted-foreground">Identity</p>
                <p className="font-mono text-sm">{data.identity}</p>
                <p className="mt-2 text-xs font-medium text-muted-foreground">Room</p>
                <p className="font-mono text-sm">{data.room}</p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">JWT</p>
                <pre className="max-h-56 overflow-auto rounded-lg border border-border bg-background p-3 text-xs leading-relaxed break-all">
                  {data.token}
                </pre>
              </div>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(data.token);
                    toast.success("Copied to clipboard");
                  } catch {
                    toast.error("Could not copy");
                  }
                }}
              >
                Copy token
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Submit the form to mint a token. It will appear here for copy/paste.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
