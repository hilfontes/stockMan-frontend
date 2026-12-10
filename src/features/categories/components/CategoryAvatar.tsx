import Image from 'next/image';
import { cn, initials } from '@/lib/utils';
import { categoryImageUrl, type Category } from '../types';

interface CategoryAvatarProps {
  category: Pick<Category, 'id' | 'name' | 'hasImage' | 'imageVersion'>;
  size?: number;
  className?: string;
}

/** Imagem circular da categoria (as categorias são a única entidade com imagem). */
export function CategoryAvatar({ category, size = 64, className }: CategoryAvatarProps) {
  if (!category.hasImage) {
    return (
      <span
        style={{ width: size, height: size }}
        className={cn('grid shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-link', className)}
        aria-hidden
      >
        {initials(category.name)}
      </span>
    );
  }
  return (
    <Image
      src={categoryImageUrl(category, size > 96 ? 'md' : 'sm')}
      alt=""
      width={size}
      height={size}
      unoptimized
      className={cn('shrink-0 rounded-full object-cover', className)}
    />
  );
}
