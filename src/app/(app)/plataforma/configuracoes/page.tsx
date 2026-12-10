import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { PlatformSettingsForm } from '@/features/security/components/PlatformSettingsForm';
import type { PlatformSettings } from '@/features/security/types';
import { api } from '@/lib/api/client';
import { requireRole } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Configurações da plataforma' };

/** Definições globais de segurança: sessões (UC-A03), bloqueio de conta (UC-A04) e 2FA (UC-A01). */
export default async function PlatformSettingsPage() {
  await requireRole('PLATFORM_ADMIN');
  const settings = await api.get<PlatformSettings>('/platform/settings');
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Configurações da plataforma" description="Políticas de segurança aplicadas a todas as Organizações. Cada alteração fica registada na auditoria." />
      <PlatformSettingsForm settings={settings} />
    </div>
  );
}
