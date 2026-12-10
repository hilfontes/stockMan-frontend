import type { Metadata } from 'next';
import { Logo } from '@/components/layout/Logo';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { LOGIN_NOTICES } from '@/features/auth/session-messages';

export const metadata: Metadata = { title: 'Entrar' };

interface LoginPageProps {
  searchParams: Promise<{ next?: string; expirada?: string; ativada?: string; motivo?: string; redefinida?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, expirada, ativada, motivo, redefinida } = await searchParams;
  let notice: string | undefined;
  let tone: 'info' | 'success' | 'error' = 'info';
  if (motivo && LOGIN_NOTICES[motivo]) {
    notice = LOGIN_NOTICES[motivo];
    if (motivo === 'conta-bloqueada') tone = 'error';
  } else if (expirada) {
    notice = 'A sua sessão terminou. Entre novamente.';
  } else if (ativada) {
    notice = 'Conta ativada. Já pode entrar com a nova palavra-passe.';
    tone = 'success';
  } else if (redefinida === 'bloqueada') {
    notice = 'A password foi alterada, mas a conta continua bloqueada. Contacte o administrador do sistema para a desbloquear.';
  } else if (redefinida) {
    notice = 'Password redefinida. Já pode entrar com a nova password.';
    tone = 'success';
  }

  return (
    <div className="space-y-6">
      <Logo className="lg:hidden" />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Entrar</h1>
        <p className="text-sm text-muted">Use o email e a palavra-passe da sua conta StockMan.</p>
      </div>
      <LoginForm next={next} notice={notice} noticeTone={tone} />
    </div>
  );
}
