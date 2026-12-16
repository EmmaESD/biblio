import type { ReactNode } from 'react'

interface ModalProps {
  onClose: () => void
  children: ReactNode
  size?: 'md' | 'lg'
}

/** Fenêtre modale : un clic sur le fond la ferme. */
export function Modal({ onClose, children, size = 'md' }: ModalProps) {
  return (
    <div
      className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onClose}
    >
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ${
          size === 'lg' ? 'max-w-2xl' : 'max-w-lg'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
