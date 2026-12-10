import type { ReactNode } from 'react';

/** Documentos para impressão: sem menu e sempre em fundo claro. */
export default function PrintLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-slate-100 text-slate-900 print:bg-white">{children}</div>;
}
