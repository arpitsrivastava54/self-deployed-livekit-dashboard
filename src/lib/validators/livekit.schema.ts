import { z } from "zod";

const phoneList = z
  .union([
    z.array(z.string().min(1)),
    z.string().transform((s) =>
      s
        .split(/[\n,]+/)
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ])
  .pipe(z.array(z.string().min(1)).min(1, "At least one number is required"));

export const createInboundTrunkSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  numbers: phoneList,
  metadata: z.string().max(4000).optional(),
  authUsername: z.string().max(200).optional(),
  authPassword: z.string().max(500).optional(),
});

export const createOutboundTrunkSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  address: z.string().min(1, "SIP server host:port is required").max(500),
  numbers: phoneList,
  metadata: z.string().max(4000).optional(),
  authUsername: z.string().max(200).optional(),
  authPassword: z.string().max(500).optional(),
});

/** Same shape as create; used for PATCH body (trunk id is in the URL). */
export const updateOutboundTrunkSchema = createOutboundTrunkSchema;

export const dispatchRuleSchema = z
  .object({
    ruleType: z.enum(["direct", "individual"]),
    roomName: z.string().max(500).optional(),
    roomPrefix: z.string().max(500).optional(),
    agentName: z.string().min(1, "Agent name is required").max(200),
    name: z.string().min(1, "Rule name is required").max(200),
    metadata: z.string().max(4000).optional(),
    trunkIds: z.array(z.string().min(1)).optional(),
    hidePhoneNumber: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.ruleType === "direct" && !data.roomName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Room name is required for direct rules",
        path: ["roomName"],
      });
    }
    if (data.ruleType === "individual" && !data.roomPrefix?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Room prefix is required for individual rules",
        path: ["roomPrefix"],
      });
    }
  });

export const updateDispatchRuleSchema = z
  .object({
    name: z.string().min(1, "Rule name is required").max(200).optional(),
    metadata: z.string().max(4000).optional(),
    trunkIds: z.array(z.string().min(1)).min(1, "Select at least one trunk").optional(),
  })
  .refine((data) => data.name !== undefined || data.metadata !== undefined || data.trunkIds !== undefined, {
    message: "At least one field is required",
    path: ["name"],
  });

export const mintTokenSchema = z.object({
  identity: z.string().min(1, "Participant identity / name is required").max(200),
  room: z.string().min(1, "Room name is required").max(200),
  canPublish: z.boolean().optional().default(true),
  canSubscribe: z.boolean().optional().default(true),
  ttl: z
    .union([z.number().positive(), z.string().min(1)])
    .optional()
    .describe("Seconds (number) or duration string e.g. 6h"),
});

export const createRoomSchema = z.object({
  name: z.string().min(1, "Room name is required").max(500),
  emptyTimeout: z.number().int().nonnegative().optional(),
  departureTimeout: z.number().int().nonnegative().optional(),
  maxParticipants: z.number().int().positive().optional(),
  metadata: z.string().max(8000).optional(),
});

export const updateRoomMetadataSchema = z.object({
  metadata: z.string().max(8000),
});

export const startRoomCompositeEgressSchema = z.object({
  roomName: z.string().min(1, "Room name is required").max(500),
  filepath: z.string().min(1, "Output filepath is required").max(2000),
  fileType: z.enum(["DEFAULT_FILETYPE", "MP4", "OGG", "MP3"]).optional(),
  layout: z.string().max(200).optional(),
  audioOnly: z.boolean().optional(),
  videoOnly: z.boolean().optional(),
});
