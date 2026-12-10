interface ModulePlaceholderProps {
  title: string;
  description: string;
  specFile: string;
  milestone: string;
}

export function ModulePlaceholder({
  title,
  description,
  specFile,
  milestone,
}: ModulePlaceholderProps) {
  return (
    <div className="space-y-4">
      <div>
        <span className="inline-flex rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
          {milestone}
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>

      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
        <p>
          Módulo especificado seguindo <strong>Spec-Driven Development</strong>.
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Especificação de referência:{' '}
          <code className="font-semibold text-emerald-600 dark:text-emerald-400">{specFile}</code>
        </p>
      </div>
    </div>
  );
}
