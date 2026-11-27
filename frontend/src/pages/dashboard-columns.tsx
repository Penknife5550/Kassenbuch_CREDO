import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export type ColumnId =
  | 'receiptNumber' | 'date' | 'description' | 'account' | 'counterAccount'
  | 'costCenter' | 'einnahme' | 'ausgabe' | 'status' | 'createdBy' | 'receipts' | 'actions';

export const COLUMN_DEFS: Record<ColumnId, { label: string; align?: 'right' }> = {
  date: { label: 'Datum' },
  account: { label: 'Konto' },
  costCenter: { label: 'KSt' },
  einnahme: { label: 'Einnahme', align: 'right' },
  ausgabe: { label: 'Ausgabe', align: 'right' },
  description: { label: 'Buchungstext' },
  status: { label: 'Status' },
  createdBy: { label: 'Gebucht von' },
  receiptNumber: { label: 'Beleg-Nr.' },
  counterAccount: { label: 'Gegenkonto' },
  receipts: { label: 'Belege' },
  actions: { label: '' },
};

export const DEFAULT_COLUMN_ORDER: ColumnId[] = [
  'date', 'account', 'costCenter', 'einnahme', 'ausgabe', 'description',
  'status', 'createdBy', 'receiptNumber', 'counterAccount', 'receipts', 'actions',
];

export function validateColumnOrder(input: unknown): ColumnId[] | null {
  if (!Array.isArray(input)) return null;
  const allIds = new Set<ColumnId>(DEFAULT_COLUMN_ORDER);
  const seen = new Set<string>();
  const result: ColumnId[] = [];
  for (const v of input) {
    if (typeof v !== 'string' || !allIds.has(v as ColumnId) || seen.has(v)) return null;
    seen.add(v);
    result.push(v as ColumnId);
  }
  if (result.length !== DEFAULT_COLUMN_ORDER.length) return null;
  return result;
}

export interface Booking {
  id: string;
  receiptNumber: number;
  bookingDate: string;
  amount: string;
  debitCredit: 'S' | 'H';
  description: string;
  isStorno: boolean;
  isFinalized: boolean;
  splitGroupId: string | null;
  account: { accountNumber: string; name: string };
  counterAccount: { accountNumber: string; name: string };
  costCenter: { code: string; name: string } | null;
  createdBy: { displayName: string };
  stornoOf: { receiptNumber: number } | null;
  stornoBookings?: { id: string }[];
}

/**
 * Spalte Einnahme (Soll) oder Ausgabe (Haben). Ein Storno ist eine Gegenbuchung
 * mit getauschtem Soll/Haben; er steht wie im Kassenbuch-PDF und in DATEV
 * (Generalumkehr) in der Spalte der Originalbuchung, mit Minus.
 */
export function bookingColumn(b: Pick<Booking, 'debitCredit' | 'isStorno'>): 'einnahme' | 'ausgabe' {
  const originalSide = b.isStorno ? (b.debitCredit === 'S' ? 'H' : 'S') : b.debitCredit;
  return originalSide === 'S' ? 'einnahme' : 'ausgabe';
}

function formatSignedAmount(b: Pick<Booking, 'amount' | 'isStorno'>): string {
  const value = parseFloat(b.amount);
  return (b.isStorno ? -value : value).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
}

export function renderCellStyle(colId: ColumnId): React.CSSProperties | undefined {
  if (colId === 'receiptNumber') return { fontWeight: 600 };
  if (colId === 'einnahme') return { color: 'var(--color-success)' };
  if (colId === 'ausgabe') return { color: 'var(--color-error)' };
  return undefined;
}

export function renderCell(
  colId: ColumnId,
  b: Booking,
  isSplit: boolean,
  idx: number,
  onStorno: (id: string) => void,
  receiptCount?: number,
  onOpenReceipts?: (b: Booking) => void,
): React.ReactNode {
  switch (colId) {
    case 'receiptNumber':
      return isSplit ? (
        idx === 0
          ? <span title="Splittbuchung">{b.receiptNumber} <span style={{ fontSize: '0.7rem', color: 'var(--color-primary)', verticalAlign: 'super' }}>Split</span></span>
          : <span style={{ paddingLeft: '0.75rem', color: 'var(--color-text-light)', fontSize: '0.8rem' }}>└ {b.receiptNumber}</span>
      ) : b.receiptNumber;
    case 'date':
      return new Date(b.bookingDate).toLocaleDateString('de-DE');
    case 'description':
      return (
        <>
          {b.description}
          {b.stornoOf && (
            <span className="text-light" style={{ fontSize: '0.75rem' }}>
              {' '}(Storno von #{b.stornoOf.receiptNumber})
            </span>
          )}
        </>
      );
    case 'account':
      return b.account.accountNumber;
    case 'counterAccount':
      return b.counterAccount.accountNumber;
    case 'costCenter':
      return b.costCenter?.code || '–';
    case 'einnahme':
    case 'ausgabe':
      return bookingColumn(b) === colId ? formatSignedAmount(b) : '';
    case 'status':
      return (
        <>
          {b.isStorno && <span className="badge badge-storno">Storno</span>}
          {b.isFinalized && <span className="badge badge-finalized">Festgeschrieben</span>}
        </>
      );
    case 'createdBy':
      return b.createdBy.displayName;
    case 'receipts': {
      // Bei Split-Buchungen Belege nur an Master-Zeile anzeigen
      if (isSplit && idx !== 0) return null;
      const count = receiptCount ?? 0;
      const hasNone = count === 0;
      return (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpenReceipts?.(b); }}
          title={hasNone ? 'Diese Buchung hat keinen Beleg' : `${count} Beleg${count !== 1 ? 'e' : ''} ansehen`}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', position: 'relative',
            fontSize: '1.1rem', padding: '2px 6px',
            color: hasNone ? 'var(--color-text-light)' : 'inherit',
          }}
          aria-label={hasNone ? 'Keine Belege' : `${count} Belege`}
        >
          📎
          {hasNone ? (
            <span style={{
              position: 'absolute', top: 0, right: 0,
              width: '8px', height: '8px', borderRadius: '50%',
              background: 'var(--color-error)',
            }} aria-hidden="true" />
          ) : (
            <span style={{
              marginLeft: '4px',
              display: 'inline-block',
              minWidth: '18px',
              padding: '1px 6px',
              borderRadius: '999px',
              background: 'var(--color-success)',
              color: '#fff',
              fontSize: '0.7rem',
              fontWeight: 700,
              lineHeight: 1.3,
            }}>{count}</span>
          )}
        </button>
      );
    }
    case 'actions':
      return !b.isStorno && !b.isFinalized && idx === 0 ? (
        <button className="btn btn-sm btn-danger" onClick={() => onStorno(b.id)}>
          Storno{isSplit ? ' (alle)' : ''}
        </button>
      ) : null;
  }
}

export function SortableTh({ id, children, align }: {
  id: ColumnId; children: React.ReactNode; align?: 'right';
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    cursor: 'grab',
    userSelect: 'none',
    opacity: isDragging ? 0.6 : 1,
    background: isDragging ? 'var(--color-secondary)' : undefined,
    textAlign: align ?? undefined,
  };
  return (
    <th ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </th>
  );
}
