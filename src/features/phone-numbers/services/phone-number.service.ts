import axiosClient from "@/lib/axios";
import type { ApiResponse } from "@/types/api.types";

import type { PhoneNumberRow } from "../types/phone-number.types";

const BASE = "/api/phone-numbers";

export const phoneNumberService = {
  list: async (): Promise<PhoneNumberRow[]> => {
    const { data } = await axiosClient.get<ApiResponse<PhoneNumberRow[]>>(BASE);
    return data.data;
  },

  create: async (payload: {
    number: string;
    username: string;
    password: string;
  }): Promise<PhoneNumberRow> => {
    const { data } = await axiosClient.post<ApiResponse<PhoneNumberRow>>(BASE, payload);
    return data.data;
  },

  update: async (
    id: string,
    payload: Partial<Pick<PhoneNumberRow, "number" | "username" | "password">>,
  ): Promise<PhoneNumberRow> => {
    const { data } = await axiosClient.patch<ApiResponse<PhoneNumberRow>>(`${BASE}/${id}`, payload);
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    await axiosClient.delete(`${BASE}/${id}`);
  },
};
