import type { RecordStatus } from '@/types/api';

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  code: string | null;
  description: string | null;
  hasImage: boolean;
  imageVersion: string | null;
  sortOrder: number;
  status: RecordStatus;
  productCount?: number;
}

export function categoryImageUrl(category: Pick<Category, 'id' | 'imageVersion'>, size: 'sm' | 'md' | 'original' = 'md'): string {
  return `/api/categories/${category.id}/image?size=${size}&v=${category.imageVersion ?? '0'}`;
}
