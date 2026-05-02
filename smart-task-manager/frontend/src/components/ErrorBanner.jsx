export default function ErrorBanner({ message, onClose }) {
  if (!message) return null

  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-100">
      <div className="flex items-start justify-between gap-3">
        <p className="leading-5">{message}</p>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-xs font-medium text-red-900 hover:bg-red-100 dark:text-red-100 dark:hover:bg-red-900/30"
          >
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  )
}

