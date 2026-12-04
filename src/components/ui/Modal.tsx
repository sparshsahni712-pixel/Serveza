import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'
/** Uses native <dialog>: focus trap, Esc to close and focus return come from the browser. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const tid = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} aria-labelledby={tid} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose() }}
      className="w-[92vw] max-w-lg rounded-card bg-ivory p-0 text-charcoal backdrop:bg-charcoal/50">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4"><h2 id={tid} className="text-3xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-sand"><X size={20} /></button></div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  )
}
export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = 'Confirm' }:
  { open: boolean; onClose: () => void; onConfirm: () => void; title: string; description: string; confirmLabel?: string }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-taupe">{description}</p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
