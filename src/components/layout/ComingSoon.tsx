import { Construction } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from './PageHeader';

interface ComingSoonProps {
  title: string;
  description: string;
  useCases: string;
  phase: 2 | 3 | 4;
}

/** Módulo previsto numa fase seguinte do plano de implementação. */
export function ComingSoon({ title, description, useCases, phase }: ComingSoonProps) {
  return (
    <div>
      <PageHeader title={title} description={description} />
      <Card className="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-link">
          <Construction className="size-7" aria-hidden />
        </span>
        <h2 className="text-lg font-semibold">Disponível na fase {phase}</h2>
        <p className="max-w-md text-sm text-muted">
          Este módulo está especificado ({useCases}) e será disponibilizado numa próxima entrega. Entretanto pode consultar o
          stock e o dashboard.
        </p>
        <Link href="/stock" className={buttonVariants({ variant: 'secondary', className: 'mt-2' })}>
          Ir para o Stock
        </Link>
      </Card>
    </div>
  );
}
