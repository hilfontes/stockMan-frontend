import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="text-sm font-semibold text-link">404</p>
        <h1 className="mt-2 text-2xl font-semibold">Página não encontrada</h1>
        <p className="mt-2 text-sm text-muted">O endereço não existe ou não tem acesso a este registo.</p>
        <Link href="/" className={buttonVariants({ className: 'mt-6' })}>
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
