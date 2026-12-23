import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icons';

/** Bottom sheet over the number pad. The board above it stays visible and tappable. */
export function Drawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const from = useRef<number | null>(null);
  useEffect(() => {
    if (open) ref.current?.querySelector<HTMLElement>('.drawer-close')?.focus({ preventScroll: true });
  }, [open]);
  const pull = (y: number) => { if (ref.current) ref.current.style.transform = y > 0 ? `translateY(${y}px)` : ''; };
  return (
    <section ref={ref} className={`drawer ${open ? 'open' : ''}`} role="dialog" aria-label="Coach" aria-hidden={!open} inert={!open}>
      <div className="drawer-bar"
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); ref.current!.style.transition = 'none'; }}
        onPointerMove={(e) => from.current !== null && pull(e.clientY - from.current)}
        onPointerUp={(e) => { if (from.current === null) return; const y = e.clientY - from.current; from.current = null; ref.current!.style.transition = ''; pull(0); if (y > 70) onClose(); }}
        onPointerCancel={() => { from.current = null; ref.current!.style.transition = ''; pull(0); }}>
        <span className="grip" aria-hidden="true" />
        <button type="button" className="icon-btn drawer-close" aria-label="Close coach" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="drawer-body">{children}</div>
    </section>
  );
}
