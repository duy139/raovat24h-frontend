import axios from "axios";
import { auth } from "../firebase/config";



// Tự động nhận diện URL: DEV dùng localhost:5001, PROD/Build dùng origin hiện tại (thông qua Nginx Proxy)
const BASE_URL = import.meta.env.DEV ? "http://localhost:5001" : window.location.origin;

const API_BASE_URL = `${BASE_URL}/api`;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default apiClient;


export const getPaymentConfirmUrl = (sessionId) => {
  return `${API_BASE_URL}/payments/confirm/${sessionId}`;
};
