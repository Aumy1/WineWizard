import React, { useEffect, useRef, useState } from 'react';

// Presentation components following Apple's Human Interface Guidelines
// (Presentation: sheets, alerts, action sheets). Built on <dialog> so focus
// containment, Escape and the inert background come from the browser.

const COMPACT = '(max-width: 760px)';
export function useCompact() {
  const query = () => typeof matchMedia === 'function' && matchMedia(COMPACT).matches;
  const [compact, setCompact] = useState(query);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined;
    const list = matchMedia(COMPACT), sync = () => setCompact(list.matches);
    list.addEventListener('change', sync); return () => list.removeEventListener('change', sync);
  }, []);
  return compact;
}

function useDialog(open) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current; if (!dialog) return;
    if (open && !dialog.open) { try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); } }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}

/*
 * Sheet: a scoped task related to the current context.
 * Compact widths: bottom sheet with a grabber, medium/large detents, swipe down
 * to dismiss. Wide widths: centred form sheet over a dimmed background.
 * Toolbar: Cancel on the leading edge, Done (or a confirm action) on the trailing edge.
 */
export function Sheet({ open, title, onDismiss, cancelLabel, doneLabel = 'Done', doneForm, onDone, detents = ['medium', 'large'], children }) {
  const compact = useCompact();
  const ref = useDialog(open);
  const [detent, setDetent] = useState(detents[0]);
  const [drag, setDrag] = useState(0);
  const start = useRef(null);
  useEffect(() => { if (open) { setDetent(detents[0]); setDrag(0); } }, [open]);

  const onPointerDown = event => { if (!compact || event.button > 0) return; start.current = event.clientY; event.currentTarget.setPointerCapture?.(event.pointerId); };
  const onPointerMove = event => { if (start.current !== null) setDrag(event.clientY - start.current); };
  const onPointerUp = () => {
    if (start.current === null) return;
    const dy = drag; start.current = null; setDrag(0);
    if (dy > 110) { if (detent === 'large' && detents.includes('medium') && dy < 260) setDetent('medium'); else onDismiss(); }
    else if (dy < -50 && detents.includes('large')) setDetent('large');
  };
  const cycle = () => { const i = detents.indexOf(detent); setDetent(detents[(i + 1) % detents.length]); };
  // A resizable sheet expands when people scroll its contents.
  const onScroll = event => { if (compact && detent === 'medium' && detents.includes('large') && event.currentTarget.scrollTop > 8) setDetent('large'); };

  return <dialog ref={ref} className={`ios-sheet ${compact ? 'compact' : 'wide'}`} data-detent={compact ? detent : undefined} aria-label={title}
    style={drag > 0 ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
    onCancel={event => { event.preventDefault(); onDismiss(); }}
    onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}>
    <div className="sheet-chrome" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      {compact && detents.length > 1 && <button type="button" className="sheet-grabber" aria-label={`Resize sheet, now ${detent}`} onClick={cycle}/>}
      <div className="sheet-toolbar">
        <span>{cancelLabel && <button type="button" className="sheet-action" onClick={onDismiss}>{cancelLabel}</button>}</span>
        <h2>{title}</h2>
        <span>{doneLabel && <button type={doneForm ? 'submit' : 'button'} form={doneForm} className="sheet-action strong" onClick={doneForm ? undefined : (onDone || onDismiss)}>{doneLabel}</button>}</span>
      </div>
    </div>
    <div className="sheet-body" onScroll={onScroll}>{children}</div>
  </dialog>;
}

/*
 * Confirmation for an action people initiated. Compact widths: action sheet
 * at the bottom (destructive choice on top, Cancel separated at the bottom).
 * Wide widths: alert with Cancel on the leading side and the action trailing.
 */
export function ConfirmDialog({ open, title, message, actionLabel, onConfirm, onCancel, destructive = true }) {
  const compact = useCompact();
  const ref = useDialog(open);
  const cancel = <button type="button" className="confirm-cancel" onClick={onCancel}>Cancel</button>;
  const action = <button type="button" className={`confirm-action ${destructive && compact ? 'destructive' : ''}`} onClick={onConfirm}>{actionLabel}</button>;
  return <dialog ref={ref} className={`ios-confirm ${compact ? 'action-sheet' : 'alert'}`} role="alertdialog" aria-label={title}
    onCancel={event => { event.preventDefault(); onCancel(); }}
    onClick={event => { if (compact && event.target === event.currentTarget) onCancel(); }}>
    {compact ? <>
      <div className="confirm-group"><div className="confirm-text"><strong>{title}</strong>{message && <p>{message}</p>}</div>{action}</div>
      {cancel}
    </> : <>
      <div className="confirm-text"><strong>{title}</strong>{message && <p>{message}</p>}</div>
      <div className="confirm-buttons">{cancel}{action}</div>
    </>}
  </dialog>;
}
