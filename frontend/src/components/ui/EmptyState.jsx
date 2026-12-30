export function EmptyState({ icon, title, description, action, className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center gap-3 p-6 ${className}`}>
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
          {icon}
        </div>
      )}
      <div className="space-y-1 max-w-xs">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {description && (
          <p className="text-xs text-inkmuted leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export default EmptyState;
