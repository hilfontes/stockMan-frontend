'use client';

import { Clock } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { logoutForInactivity } from '../actions/logout';
import { keepSessionAlive } from '../actions/security';

/** Partilhados entre separadores: atividade num separador mantém os outros ativos. */
const ACTIVITY_KEY = 'sm-last-activity';
const PING_KEY = 'sm-last-ping';
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'] as const;
/** Gravação da atividade no browser no máximo a cada 5 s. */
const RECORD_THROTTLE_MS = 5_000;
/** Pedido ao servidor ("keep-alive") no máximo a cada 4 minutos enquanto há atividade. */
const PING_THROTTLE_MS = 4 * 60_000;

function readNumber(key: string): number {
  const value = Number(window.localStorage.getItem(key));
  return Number.isFinite(value) ? value : 0;
}

interface IdleGuardProps {
  idleMinutes: number;
  warningMinutes: number;
}

/**
 * UC-A03 — deteta a atividade real (rato, teclado, toque, scroll), mantém a sessão do servidor
 * viva enquanto há atividade e, aos `idleMinutes` sem atividade, mostra o aviso com contagem
 * decrescente; sem resposta em `warningMinutes`, termina a sessão.
 */
export function IdleGuard({ idleMinutes, warningMinutes }: IdleGuardProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const warningRef = useRef(false);
  const loggingOut = useRef(false);
  const lastRecord = useRef(0);

  const ping = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - readNumber(PING_KEY) < PING_THROTTLE_MS) return;
    window.localStorage.setItem(PING_KEY, String(now));
    await keepSessionAlive();
  }, []);

  const recordActivity = useCallback(() => {
    const now = Date.now();
    window.localStorage.setItem(ACTIVITY_KEY, String(now));
    lastRecord.current = now;
  }, []);

  const keepAlive = useCallback(() => {
    recordActivity();
    warningRef.current = false;
    setSecondsLeft(null);
    void ping(true);
  }, [ping, recordActivity]);

  useEffect(() => {
    recordActivity();
    const onActivity = () => {
      // Durante o aviso só o botão "Manter sessão ativa" reinicia o contador.
      if (warningRef.current || Date.now() - lastRecord.current < RECORD_THROTTLE_MS) return;
      recordActivity();
      void ping();
    };
    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, onActivity, { passive: true });

    const idleMs = idleMinutes * 60_000;
    const totalMs = (idleMinutes + warningMinutes) * 60_000;
    const timer = window.setInterval(() => {
      const idleFor = Date.now() - readNumber(ACTIVITY_KEY);
      if (idleFor >= totalMs) {
        if (!loggingOut.current) {
          loggingOut.current = true;
          void logoutForInactivity();
        }
        return;
      }
      if (idleFor >= idleMs) {
        warningRef.current = true;
        setSecondsLeft(Math.ceil((totalMs - idleFor) / 1000));
      } else if (warningRef.current) {
        // Atividade noutro separador
        warningRef.current = false;
        setSecondsLeft(null);
      }
    }, 1000);

    return () => {
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity);
      window.clearInterval(timer);
    };
  }, [idleMinutes, warningMinutes, ping, recordActivity]);

  if (secondsLeft === null) return null;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <Dialog open onClose={keepAlive} title="A sua sessão vai terminar" className="w-[min(100%-2rem,26rem)]">
      <div className="space-y-5" role="alertdialog" aria-live="assertive">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-status-low-soft text-status-low">
            <Clock className="size-5" aria-hidden />
          </span>
          <p className="text-sm text-muted">
            Não detetámos atividade nos últimos {idleMinutes} minutos. Por segurança, a sessão termina dentro de{' '}
            <strong className="font-mono text-base text-foreground tabular-nums">
              {minutes}:{seconds}
            </strong>
            .
          </p>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={() => {
              loggingOut.current = true;
              void logoutForInactivity();
            }}
          >
            Terminar sessão
          </Button>
          <Button onClick={keepAlive} autoFocus>
            Manter sessão ativa
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
