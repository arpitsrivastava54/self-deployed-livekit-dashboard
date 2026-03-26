/** Plain JSON returned from LiveKit SIP protobuf `toJson` */
export type SipTrunkJson = Record<string, unknown>;

/** Outbound trunk row from ListSIPOutboundTrunk (JSON keys are camelCase). */
export interface OutboundTrunkListItem {
  sipTrunkId?: string;
  name?: string;
  address?: string;
  numbers?: string[];
  metadata?: string;
  authUsername?: string;
  /** May be present in LiveKit list JSON; often empty if redacted server-side. */
  authPassword?: string;
}

/** Inbound trunk row from ListSIPInboundTrunk (JSON keys are camelCase). */
export interface InboundTrunkListItem {
  sipTrunkId?: string;
  name?: string;
  numbers?: string[];
  metadata?: string;
  authUsername?: string;
  authPassword?: string;
}

export interface DispatchRuleListItem {
  sipDispatchRuleId?: string;
  name?: string;
  metadata?: string;
  trunkIds?: string[];
  rule?: {
    dispatchRuleIndividual?: {
      roomPrefix?: string;
    };
  };
}

/** Room / Egress JSON from LiveKit protobuf `toJson` */
export type RoomJson = Record<string, unknown>;
export type EgressInfoJson = Record<string, unknown>;
export type SipDispatchRuleJson = Record<string, unknown>;

export interface MintTokenResult {
  token: string;
  identity: string;
  room: string;
}
