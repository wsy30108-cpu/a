/**
 * RSS阅读器 API 服务
 */
const API_BASE = process.env.EXPO_PUBLIC_BACKEND_BASE_URL || 'http://localhost:9091';

// 身份类型
export interface Identity {
  id: string;
  name: string;
  description: string;
  icon: string;
  recommendedKeywords: string[];
  recommendedSources: RecommendedSource[];
}

export interface RecommendedSource {
  name: string;
  url: string;
  category: string;
  description: string;
}

// 信源类型
export interface Source {
  id: string;
  name: string;
  url: string;
  category: string;
  description?: string;
  favicon?: string;
  lastFetched?: string;
  articleCount: number;
}

// 关键词类型
export interface Keyword {
  id: string;
  word: string;
  source: 'user' | 'system';
}

// 文章类型
export interface Article {
  id: string;
  title: string;
  summary?: string;
  content?: string;
  source: string;
  sourceUrl: string;
  publishedAt: string;
  imageUrl?: string;
  readTime?: number;
}

// 行业信息
export interface Industry {
  id: string;
  name: string;
  icon: string;
  sourceCount: number;
}

// 舆情信息
export interface PublicSentiment {
  id: string;
  title: string;
  summary: string;
  source: string;
  heat: number;
  trend: 'up' | 'down' | 'stable';
  publishedAt: string;
  imageUrl?: string;
}

// 聚合文章类型（多源去重）
export interface SourceEntry {
  name: string;
  url: string;
  time: string;
}

export interface AggregatedArticle {
  id: string;
  title: string;
  summary: string;
  sources: SourceEntry[];
  publishedAt: string;
  heat: number;
  category?: string;
  imageUrl?: string;
}

// 通用 get/post 方法
export async function get<T = any>(path: string, params?: Record<string, string>): Promise<T> {
  const url = params
    ? path + "?" + new URLSearchParams(params).toString()
    : path;
  const response = await fetch(`${API_BASE}${url}`);
  if (!response.ok) throw new Error(`GET ${path} failed: ${response.status}`);
  return response.json() as Promise<T>;
}

export async function post<T = any>(path: string, body?: any): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`POST ${path} failed: ${response.status}`);
  return response.json() as Promise<T>;
}

export async function put<T = any>(path: string, body?: any): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`PUT ${path} failed: ${response.status}`);
  return response.json() as Promise<T>;
}

// 用户配置
export interface UserConfig {
  identity?: Identity;
  keywords: Keyword[];
  sources: Source[];
  hasCompletedOnboarding: boolean;
}

// 获取身份列表
export async function fetchIdentities(): Promise<Identity[]> {
  const response = await fetch(`${API_BASE}/api/v1/identities`);
  if (!response.ok) throw new Error('Failed to fetch identities');
  return response.json();
}

// 获取行业列表
export async function fetchIndustries(): Promise<Industry[]> {
  const response = await fetch(`${API_BASE}/api/v1/industries`);
  if (!response.ok) throw new Error('Failed to fetch industries');
  return response.json();
}

// 获取行业信源
export async function fetchIndustrySources(industryId: string): Promise<Source[]> {
  const response = await fetch(`${API_BASE}/api/v1/industries/${industryId}/sources`);
  if (!response.ok) throw new Error('Failed to fetch industry sources');
  return response.json();
}

// 获取个人信息流
export async function fetchPersonalFeed(page = 1, limit = 20): Promise<Article[]> {
  const response = await fetch(`${API_BASE}/api/v1/feed/personal?page=${page}&limit=${limit}`);
  if (!response.ok) throw new Error('Failed to fetch personal feed');
  return response.json();
}

// 获取行业信息流
export async function fetchIndustryFeed(industryId: string, page = 1, limit = 20): Promise<Article[]> {
  const response = await fetch(`${API_BASE}/api/v1/feed/industry/${industryId}?page=${page}&limit=${limit}`);
  if (!response.ok) throw new Error('Failed to fetch industry feed');
  return response.json();
}

// 获取泛舆情
export async function fetchPublicSentiments(page = 1, limit = 20): Promise<PublicSentiment[]> {
  const response = await fetch(`${API_BASE}/api/v1/sentiments?page=${page}&limit=${limit}`);
  if (!response.ok) throw new Error('Failed to fetch public sentiments');
  return response.json();
}

// 获取用户配置
export async function fetchUserConfig(): Promise<UserConfig> {
  const response = await fetch(`${API_BASE}/api/v1/user/config`);
  if (!response.ok) throw new Error('Failed to fetch user config');
  return response.json();
}

// 更新用户配置
export async function updateUserConfig(config: Partial<UserConfig>): Promise<UserConfig> {
  const response = await fetch(`${API_BASE}/api/v1/user/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!response.ok) throw new Error('Failed to update user config');
  return response.json();
}

// 统一 API 对象
export const api = {
  get,
  post,
  put,
};

// 添加关键词
export async function addKeyword(word: string): Promise<Keyword> {
  const response = await fetch(`${API_BASE}/api/v1/user/keywords`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word }),
  });
  if (!response.ok) throw new Error('Failed to add keyword');
  return response.json();
}

// 删除关键词
export async function deleteKeyword(keywordId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/v1/user/keywords/${keywordId}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete keyword');
}

// 添加信源
export async function addSource(source: Omit<Source, 'id' | 'articleCount'>): Promise<Source> {
  const response = await fetch(`${API_BASE}/api/v1/user/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(source),
  });
  if (!response.ok) throw new Error('Failed to add source');
  return response.json();
}

// 删除信源
export async function deleteSource(sourceId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/v1/user/sources/${sourceId}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete source');
}

// 批量导入信源（Excel/Word）
export async function importSourcesFromFile(fileUri: string, fileName: string): Promise<{ imported: number; failed: number; errors?: string[] }> {
  const formData = new FormData();
  formData.append('file', {
    uri: fileUri,
    type: fileName.endsWith('.xlsx') ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/msword',
    name: fileName,
  } as any);

  const response = await fetch(`${API_BASE}/api/v1/user/sources/import`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to import sources');
  return response.json();
}

// 完成引导流程
export async function completeOnboarding(config: UserConfig): Promise<UserConfig> {
  const response = await fetch(`${API_BASE}/api/v1/user/onboarding/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!response.ok) throw new Error('Failed to complete onboarding');
  return response.json();
}
