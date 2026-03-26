export const queryKeys = {
  livekit: {
    inboundTrunks: ["livekit", "sip", "inbound"] as const,
    outboundTrunks: ["livekit", "sip", "outbound"] as const,
    dispatchRules: ["livekit", "sip", "dispatch-rules"] as const,
    rooms: ["livekit", "rooms"] as const,
    egress: ["livekit", "egress"] as const,
  },
  phoneNumbers: {
    list: ["phone-numbers", "list"] as const,
  },
} as const;
