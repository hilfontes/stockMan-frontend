'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ROUTES } from '@/constants/routes';

const NOTICES: Record<string, { text: string; link?: { href: string; label: string } }> = {
  // UC-A03 2.1.2
  'sessao-anterior': { text: 'A sua sessão anterior foi terminada porque iniciou sessão noutro dispositivo.' },
  'codigos-recuperacao': {
    text: 'Restam poucos códigos de recuperação da verificação em dois passos.',
    link: { href: ROUTES.security, label: 'Gerar novos códigos' },
  },
};

/** Aviso após o login (parâmetro `aviso` no URL). */
export function SessionNotice() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const notice = NOTICES[params.get('aviso') ?? ''];
  if (!notice) return null;

  const dismiss = () => {
    const next = new URLSearchParams(params.toString());
    next.delete('aviso');
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <div role="status" className="mb-4 flex items-start gap-3 rounded-lg border border-status-low/30 bg-status-low-soft px-4 py-3 text-sm text-status-low">
      <p className="flex-1">
        {notice.text}{' '}
        {notice.link && (
          <Link href={notice.link.href} className="font-medium underline">
            {notice.link.label}
          </Link>
        )}
      </p>
      <button type="button" onClick={dismiss} className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10" aria-label="Fechar aviso">
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
