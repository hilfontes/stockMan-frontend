import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { getUnitsOfMeasure } from '@/features/products/queries/get-products';
import { OrganizationTwoFactorToggle } from '@/features/security/components/OrganizationTwoFactorToggle';
import { UnitOfMeasureForm } from '@/features/settings/components/UnitOfMeasureForm';
import { api } from '@/lib/api/client';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Configurações' };

/** Configurações da Organização — unidades de medida (motivos de ajuste e numeração nas fases seguintes). */
export default async function SettingsPage() {
  const session = await requireRole('SUPER_ADMIN');
  const [units, organization] = await Promise.all([getUnitsOfMeasure(), api.get<{ requireTwoFactor?: boolean }>('/organization')]);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Configurações" description={`Parâmetros de ${session.organization?.name ?? 'Organização'}`} />
      <Card>
        <CardHeader>
          <CardTitle>Segurança</CardTitle>
        </CardHeader>
        <CardContent>
          <OrganizationTwoFactorToggle required={organization.requireTwoFactor ?? false} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Unidades de medida</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <UnitOfMeasureForm />
        </CardContent>
        <Table>
          <THead>
            <tr>
              <TH>Código</TH>
              <TH>Nome</TH>
              <TH>Estado</TH>
            </tr>
          </THead>
          <TBody>
            {units.map((u) => (
              <TR key={u.id}>
                <TD className="font-mono text-xs">{u.code}</TD>
                <TD>{u.name}</TD>
                <TD>{u.status === 'ACTIVE' ? <Badge tone="ok" dot>Ativa</Badge> : <Badge dot>Inativa</Badge>}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
