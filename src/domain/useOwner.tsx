import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db } from '../db/local';
import { EmptyState } from '../ui/EmptyState';
import { LockIcon, TrophyIcon } from '../ui/Icons';

/** ¿Es mío este locke? undefined mientras carga. Un locke creado sin conexión aún sin `owner_id` es mío. */
export function useIsMine(lockeId: string): boolean | undefined {
  const { session } = useAuth();
  const uid = session?.uid;
  const owner = useLiveQuery(async () => {
    const l = await db.locke.get(lockeId);
    return l ? ((l.owner_id as string | undefined) ?? uid ?? null) : null;
  }, [lockeId, uid]);
  if (owner === undefined) return undefined;
  return owner === uid;
}

/** Envuelve las pantallas de edición: solo el dueño del locke puede usarlas. */
export function OwnerOnly({ children }: { children: ReactNode }) {
  const { id = '' } = useParams();
  const mine = useIsMine(id);
  if (mine === false) {
    return (
      <section className="page">
        <EmptyState
          icon={<LockIcon size={24} />}
          title="Vista de solo lectura"
          description="Este locke pertenece a otro entrenador: puedes visitar su Hall of Fame, pero no modificarlo."
          action={
            <Link to={`/hall/${id}`} className="btn btn--gold">
              <TrophyIcon size={15} />
              <span>Ver su Hall of Fame</span>
            </Link>
          }
        />
      </section>
    );
  }
  return <>{children}</>;
}
