import axios from 'axios';
import type { 
  User, 
  LoginRequest, 
  RegisterRequest, 
  AuthResponse, 
  RefreshTokenResponse,
  UpdateUserRequest,
  UsersResponse
} from '../types/user';

// 根据环境选择 API 地址
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://8.135.17.125:9090';

export const API_URL = API_BASE_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// 存储 refresh token
let refreshToken: string | null = localStorage.getItem('refreshToken');

// 请求拦截器 - 添加 token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 响应拦截器 - 处理 401 和 token 刷新
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb);
};

const onTokenRefreshed = (token: string) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refresh = refreshToken || localStorage.getItem('refreshToken');
        if (!refresh) {
          throw new Error('No refresh token');
        }

        const { data } = await axios.post<RefreshTokenResponse>(
          `${API_BASE_URL}/api/auth/refresh`,
          { refreshToken: refresh }
        );

        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        refreshToken = data.refreshToken;

        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        onTokenRefreshed(data.accessToken);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        refreshToken = null;
        
        // 跳转到登录页
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// 认证 API
export const authApi = {
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/api/auth/login', credentials);
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    refreshToken = data.refreshToken;
    return data;
  },

  register: async (userData: RegisterRequest): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/api/auth/register', userData);
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    refreshToken = data.refreshToken;
    return data;
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/api/auth/logout');
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      refreshToken = null;
    }
  },

  getCurrentUser: async (): Promise<User> => {
    const { data } = await api.get<User>('/api/auth/me');
    return data;
  },

  verifyEmail: async (token: string): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>(`/api/auth/verify/${token}`);
    return data;
  },

  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>('/api/auth/forgot-password', { email });
    return data;
  },

  resetPassword: async (token: string, password: string): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>(`/api/auth/reset-password/${token}`, { password });
    return data;
  },

  refreshToken: async (): Promise<RefreshTokenResponse> => {
    const refresh = refreshToken || localStorage.getItem('refreshToken');
    const { data } = await axios.post<RefreshTokenResponse>(
      `${API_BASE_URL}/api/auth/refresh`,
      { refreshToken: refresh }
    );
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    refreshToken = data.refreshToken;
    return data;
  },
};

// 用户管理 API（管理员）
export const userApi = {
  list: async (
    page: number = 1,
    pageSize: number = 10,
    search?: string
  ): Promise<UsersResponse> => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (search) params.append('search', search);
    const { data } = await api.get<UsersResponse>(`/api/users?${params}`);
    return data;
  },

  get: async (id: string): Promise<User> => {
    const { data } = await api.get<User>(`/api/users/${id}`);
    return data;
  },

  update: async (id: string, userData: UpdateUserRequest): Promise<User> => {
    const { data } = await api.put<User>(`/api/users/${id}`, userData);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/users/${id}`);
  },

  toggleActive: async (id: string): Promise<User> => {
    const { data } = await api.post<User>(`/api/users/${id}/toggle-active`);
    return data;
  },
};

export default api;
