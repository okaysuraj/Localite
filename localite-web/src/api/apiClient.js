import axios from 'axios';
import { auth } from '../firebase';
import { API_URL } from '../config';

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 20000,
});

apiClient.interceptors.request.use(async (config) => {
  if (auth.currentUser && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  }
  return config;
});

export async function request(url, options = {}) {
  try {
    return (await apiClient.request({ url, ...options })).data;
  } catch (error) {
    const detail = error.response?.data;
    const message =
      typeof detail === 'string' && detail
        ? detail
        : detail?.message ||
          detail?.detail ||
          (error.code === 'ECONNABORTED'
            ? 'The server took too long to respond. Try again.'
            : 'Could not reach Localite. Check your connection.');
    const failure = new Error(message, { cause: error });
    failure.status = error.response?.status;
    throw failure;
  }
}
