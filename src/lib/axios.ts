import axios from "axios";

const axiosClient = axios.create({
  baseURL: "",
  timeout: 60_000,
  headers: { "Content-Type": "application/json" },
});

axiosClient.interceptors.request.use((config) => {
  const secret =
    typeof window !== "undefined"
      ? process.env.NEXT_PUBLIC_ADMIN_DASHBOARD_SECRET
      : undefined;
  if (secret) {
    config.headers.set("x-admin-secret", secret);
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const message =
      axios.isAxiosError(error) && error.response?.data?.message
        ? String(error.response.data.message)
        : error instanceof Error
          ? error.message
          : "Something went wrong";
    return Promise.reject(new Error(message));
  },
);

export default axiosClient;
