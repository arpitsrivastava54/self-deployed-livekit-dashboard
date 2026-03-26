import axiosClient from "@/lib/axios";
import type { ApiResponse } from "@/types/api.types";

import type {
  DispatchRuleListItem,
  EgressInfoJson,
  MintTokenResult,
  RoomJson,
  SipDispatchRuleJson,
  SipTrunkJson,
} from "../types/livekit.types";

const BASE = "/api/livekit";

export const livekitService = {
  listInboundTrunks: async (): Promise<SipTrunkJson[]> => {
    const { data } = await axiosClient.get<ApiResponse<SipTrunkJson[]>>(`${BASE}/sip/inbound`);
    return data.data;
  },

  createInboundTrunk: async (payload: {
    name: string;
    numbers: string[];
    metadata?: string;
    authUsername?: string;
    authPassword?: string;
  }): Promise<SipTrunkJson> => {
    const { data } = await axiosClient.post<ApiResponse<SipTrunkJson>>(
      `${BASE}/sip/inbound`,
      payload,
    );
    return data.data;
  },

  listOutboundTrunks: async (): Promise<SipTrunkJson[]> => {
    const { data } = await axiosClient.get<ApiResponse<SipTrunkJson[]>>(`${BASE}/sip/outbound`);
    return data.data;
  },

  createOutboundTrunk: async (payload: {
    name: string;
    address: string;
    numbers: string[];
    metadata?: string;
    authUsername?: string;
    authPassword?: string;
  }): Promise<SipTrunkJson> => {
    const { data } = await axiosClient.post<ApiResponse<SipTrunkJson>>(
      `${BASE}/sip/outbound`,
      payload,
    );
    return data.data;
  },

  updateOutboundTrunk: async (
    sipTrunkId: string,
    payload: {
      name: string;
      address: string;
      numbers: string[];
      metadata?: string;
      authUsername?: string;
      authPassword?: string;
    },
  ): Promise<SipTrunkJson> => {
    const { data } = await axiosClient.patch<ApiResponse<SipTrunkJson>>(
      `${BASE}/sip/outbound/${encodeURIComponent(sipTrunkId)}`,
      payload,
    );
    return data.data;
  },

  deleteOutboundTrunk: async (sipTrunkId: string): Promise<SipTrunkJson> => {
    const { data } = await axiosClient.delete<ApiResponse<SipTrunkJson>>(
      `${BASE}/sip/outbound/${encodeURIComponent(sipTrunkId)}`,
    );
    return data.data;
  },

  listDispatchRules: async (): Promise<DispatchRuleListItem[]> => {
    const { data } = await axiosClient.get<ApiResponse<DispatchRuleListItem[]>>(
      `${BASE}/sip/dispatch-rules`,
    );
    return data.data;
  },

  createDispatchRule: async (payload: {
    ruleType: "direct" | "individual";
    roomName?: string;
    roomPrefix?: string;
    name?: string;
    agentName?: string;
    metadata?: string;
    trunkIds?: string[];
    hidePhoneNumber?: boolean;
  }): Promise<SipDispatchRuleJson> => {
    const { data } = await axiosClient.post<ApiResponse<SipDispatchRuleJson>>(
      `${BASE}/sip/dispatch-rules`,
      payload,
    );
    return data.data;
  },

  updateDispatchRule: async (
    sipDispatchRuleId: string,
    payload: {
      name?: string;
      metadata?: string;
      trunkIds?: string[];
    },
  ): Promise<SipDispatchRuleJson> => {
    const { data } = await axiosClient.patch<ApiResponse<SipDispatchRuleJson>>(
      `${BASE}/sip/dispatch-rules/${encodeURIComponent(sipDispatchRuleId)}`,
      payload,
    );
    return data.data;
  },

  deleteDispatchRule: async (sipDispatchRuleId: string): Promise<SipDispatchRuleJson> => {
    const { data } = await axiosClient.delete<ApiResponse<SipDispatchRuleJson>>(
      `${BASE}/sip/dispatch-rules/${encodeURIComponent(sipDispatchRuleId)}`,
    );
    return data.data;
  },

  mintToken: async (payload: {
    identity: string;
    room: string;
    canPublish?: boolean;
    canSubscribe?: boolean;
    ttl?: number | string;
  }): Promise<MintTokenResult> => {
    const { data } = await axiosClient.post<ApiResponse<MintTokenResult>>(
      `${BASE}/token`,
      payload,
    );
    return data.data;
  },

  listRooms: async (names?: string[]): Promise<RoomJson[]> => {
    const qs =
      names && names.length > 0 ? `?names=${encodeURIComponent(names.join(","))}` : "";
    const { data } = await axiosClient.get<ApiResponse<RoomJson[]>>(`${BASE}/rooms${qs}`);
    return data.data;
  },

  createRoom: async (payload: {
    name: string;
    emptyTimeout?: number;
    departureTimeout?: number;
    maxParticipants?: number;
    metadata?: string;
  }): Promise<RoomJson> => {
    const { data } = await axiosClient.post<ApiResponse<RoomJson>>(`${BASE}/rooms`, payload);
    return data.data;
  },

  updateRoomMetadata: async (roomName: string, metadata: string): Promise<RoomJson> => {
    const { data } = await axiosClient.patch<ApiResponse<RoomJson>>(
      `${BASE}/rooms/${encodeURIComponent(roomName)}`,
      { metadata },
    );
    return data.data;
  },

  deleteRoom: async (roomName: string): Promise<{ room: string }> => {
    const { data } = await axiosClient.delete<ApiResponse<{ room: string }>>(
      `${BASE}/rooms/${encodeURIComponent(roomName)}`,
    );
    return data.data;
  },

  listEgress: async (filters?: {
    roomName?: string;
    egressId?: string;
    active?: boolean;
    status?: number;
  }): Promise<EgressInfoJson[]> => {
    const p = new URLSearchParams();
    if (filters?.roomName) p.set("roomName", filters.roomName);
    if (filters?.egressId) p.set("egressId", filters.egressId);
    if (filters?.active !== undefined) p.set("active", String(filters.active));
    if (filters?.status !== undefined) p.set("status", String(filters.status));
    const qs = p.toString() ? `?${p.toString()}` : "";
    const { data } = await axiosClient.get<ApiResponse<EgressInfoJson[]>>(`${BASE}/egress${qs}`);
    return data.data;
  },

  startRoomCompositeEgress: async (payload: {
    roomName: string;
    filepath: string;
    fileType?: "DEFAULT_FILETYPE" | "MP4" | "OGG" | "MP3";
    layout?: string;
    audioOnly?: boolean;
    videoOnly?: boolean;
  }): Promise<EgressInfoJson> => {
    const { data } = await axiosClient.post<ApiResponse<EgressInfoJson>>(
      `${BASE}/egress`,
      payload,
    );
    return data.data;
  },

  stopEgress: async (egressId: string): Promise<EgressInfoJson> => {
    const { data } = await axiosClient.delete<ApiResponse<EgressInfoJson>>(
      `${BASE}/egress/${encodeURIComponent(egressId)}`,
    );
    return data.data;
  },
};
