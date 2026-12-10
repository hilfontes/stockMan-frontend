import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/utils';
import { returnEventLabel } from '../labels';
import type { DocumentEvent } from '../types';

/** UC-T10 — histórico da devolução (quem fez o quê e quando). */
export function ReturnTimeline({ events }: { events: DocumentEvent[] }) {
  const ordered = [...events].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico</CardTitle>
      </CardHeader>
      <CardContent>
        {ordered.length === 0 ? (
          <p className="text-sm text-muted">Sem eventos registados.</p>
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-5">
            {ordered.map((e) => (
              <li key={e.id} className="relative">
                <span aria-hidden className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full border-2 border-surface bg-primary" />
                <p className="text-sm font-medium">{returnEventLabel(e.action)}</p>
                <p className="text-xs text-muted">
                  {formatDateTime(e.createdAt)}
                  {e.user ? ` · ${e.user.name}` : ' · Sistema'}
                </p>
                {e.comment && <p className="mt-1 rounded-md bg-surface-muted px-2 py-1 text-sm">{e.comment}</p>}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
