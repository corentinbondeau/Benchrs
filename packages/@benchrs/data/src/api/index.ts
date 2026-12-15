/**
 * API Client Layer
 * HTTP client with interceptors, offline support, and auto-retry
 */

import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import type { ApiResponse, PaginatedResponse } from '@benchrs/shared';

export interface APIClientConfig {
  baseURL: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  onTokenExpired?: () => Promise<void>;
}

export class APIClient {
  private client: AxiosInstance;
  private config: APIClientConfig;
  private retryAttempts: number;
  private retryDelay: number;

  constructor(config: APIClientConfig) {
    this.config = config;
    this.retryAttempts = config.retryAttempts || 3;
    this.retryDelay = config.retryDelay || 1000;

    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 30000,
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('benchrs:auth:token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // Handle 401 Unauthorized
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          if (this.config.onTokenExpired) {
            await this.config.onTokenExpired();
          }

          // Retry request with new token
          return this.client(originalRequest);
        }

        return Promise.reject(error);
      }
    );
  }

  async get<T>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<T> {
    return this.executeWithRetry(() => this.client.get<ApiResponse<T>>(url, config))
      .then((res) => res.data?.data as T);
  }

  async post<T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    return this.executeWithRetry(() =>
      this.client.post<ApiResponse<T>>(url, data, config)
    ).then((res) => res.data?.data as T);
  }

  async put<T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    return this.executeWithRetry(() =>
      this.client.put<ApiResponse<T>>(url, data, config)
    ).then((res) => res.data?.data as T);
  }

  async patch<T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T> {
    return this.executeWithRetry(() =>
      this.client.patch<ApiResponse<T>>(url, data, config)
    ).then((res) => res.data?.data as T);
  }

  async delete<T>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<T> {
    return this.executeWithRetry(() =>
      this.client.delete<ApiResponse<T>>(url, config)
    ).then((res) => res.data?.data as T);
  }

  async getPaginated<T>(
    url: string,
    page = 1,
    perPage = 20
  ): Promise<PaginatedResponse<T>> {
    return this.get<PaginatedResponse<T>>(`${url}?page=${page}&per_page=${perPage}`);
  }

  private async executeWithRetry<T>(
    fn: () => Promise<AxiosResponse<T>>
  ): Promise<AxiosResponse<T>> {
    let attempt = 0;

    while (attempt < this.retryAttempts) {
      try {
        return await fn();
      } catch (error) {
        attempt++;

        // Don't retry on client errors (4xx) except 429 (rate limit)
        if (axios.isAxiosError(error)) {
          const status = error.response?.status;
          if (status && status >= 400 && status < 500 && status !== 429) {
            throw error;
          }
        }

        if (attempt >= this.retryAttempts) {
          throw error;
        }

        // Wait before retrying
        await new Promise((resolve) =>
          setTimeout(resolve, this.retryDelay * attempt)
        );
      }
    }

    throw new Error('Max retries exceeded');
  }

  setToken(token: string): void {
    this.client.defaults.headers.common.Authorization = `Bearer ${token}`;
  }

  clearToken(): void {
    delete this.client.defaults.headers.common.Authorization;
  }
}

let apiClientInstance: APIClient | null = null;

export function initializeAPIClient(config: APIClientConfig): APIClient {
  apiClientInstance = new APIClient(config);
  return apiClientInstance;
}

export function getAPIClient(): APIClient {
  if (!apiClientInstance) {
    throw new Error(
      'APIClient not initialized. Call initializeAPIClient() first.'
    );
  }
  return apiClientInstance;
}
