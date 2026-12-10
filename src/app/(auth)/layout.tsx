import type { ReactNode } from 'react';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-white lg:flex dark:bg-primary-soft">
        <Logo className="text-white [&>span:first-child]:bg-white [&>span:first-child]:text-[#2563EB]" />
        <div className="relative z-10 max-w-md space-y-4">
          <h1 className="text-3xl font-semibold leading-tight">O stock de todas as unidades de negócio, num só lugar.</h1>
          <p className="text-white/80">
            Pontos de stock, remessas entre armazéns e lojas, receções, inventário e relatórios — com o controlo de cada
            organização totalmente separado.
          </p>
        </div>
        <p className="text-sm text-white/60">© {new Date().getFullYear()} StockMan</p>
        <div aria-hidden className="absolute -right-24 -bottom-24 size-96 rounded-full bg-white/10" />
        <div aria-hidden className="absolute top-24 -right-10 size-40 rounded-full bg-white/10" />
      </section>
      <main className="flex flex-col">
        <div className="flex justify-end p-4">
          <ThemeToggle persist={false} />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>
  );
}
