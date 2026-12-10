import { getSession } from '@/lib/auth/session';
import type { BusinessUnit } from '../types';
import { BusinessUnitFormClient } from './BusinessUnitFormClient';

/**
 * UC-S01 — Dados da UN. O Admin da UN só altera contactos (a API volta a validar):
 * os restantes campos, incluindo "Remessas e Receção", ficam só de leitura.
 */
export async function BusinessUnitForm({ unit, readOnly, notice }: { unit?: BusinessUnit; readOnly?: boolean; notice?: string }) {
  const session = await getSession();
  return (
    <BusinessUnitFormClient unit={unit} readOnly={readOnly} notice={notice} contactOnly={session.user.role !== 'SUPER_ADMIN'} />
  );
}
