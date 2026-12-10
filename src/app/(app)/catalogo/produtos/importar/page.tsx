import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { ROUTES } from '@/constants/routes';
import { ProductImportWizard } from '@/features/products/import/ProductImportWizard';
import { IMPORT_COLUMNS } from '@/features/products/import/types';
import { canManageCatalog, getSession } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Importar produtos' };

/** UC-S05 A3 — Importar produtos a partir de um ficheiro Excel ou CSV. */
export default async function ImportProductsPage() {
  const session = await getSession();
  if (!canManageCatalog(session)) redirect(ROUTES.products.list);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="Importar produtos"
        description="Crie ou atualize vários produtos de uma vez a partir de um ficheiro Excel"
        actions={
          <Link href={ROUTES.products.list} className={buttonVariants({ variant: 'secondary' })}>
            Voltar aos produtos
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>1. Descarregar o modelo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted">
            Preencha uma linha por produto na folha &quot;Produtos&quot;, mantendo os cabeçalhos. Um SKU vazio ou novo cria um produto; um SKU que já
            existe atualiza esse produto (as células vazias mantêm o valor atual). O modelo inclui listas com as categorias, unidades e fornecedores
            válidos e uma folha de instruções.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href="/api/products/import-template" className={buttonVariants()} download>
              <Download aria-hidden /> Modelo vazio (.xlsx)
            </a>
            <a href="/api/products/import-template?comProdutos=1" className={buttonVariants({ variant: 'secondary' })} download>
              <Download aria-hidden /> Modelo com os produtos atuais
            </a>
          </div>
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium text-link">Ordem e formato das colunas</summary>
            <div className="mt-3 overflow-x-auto rounded-lg border border-border">
              <Table>
                <THead>
                  <TR>
                    <TH className="w-10">#</TH>
                    <TH>Coluna</TH>
                    <TH>Obrigatória</TH>
                    <TH>Formato</TH>
                    <TH>Exemplo</TH>
                  </TR>
                </THead>
                <TBody>
                  {IMPORT_COLUMNS.map((c, i) => (
                    <TR key={c.header}>
                      <TD className="tabular-nums text-muted">{i + 1}</TD>
                      <TD className="font-medium">{c.header}</TD>
                      <TD>{c.required ? <Badge tone="info">Produto novo</Badge> : <span className="text-muted">Não</span>}</TD>
                      <TD className="text-sm">{c.format}</TD>
                      <TD className="font-mono text-xs">{c.example}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </details>
        </CardContent>
      </Card>

      <ProductImportWizard />
    </div>
  );
}
