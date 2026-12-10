import 'server-only';
import { cache } from 'react';
import { api } from '@/lib/api/client';
import type { Category } from '../types';

export const getCategories = cache((status?: 'ACTIVE' | 'INACTIVE'): Promise<Category[]> =>
  api.get<Category[]>(`/categories${status ? `?status=${status}` : ''}`),
);
