import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'No data yet',
  description = 'Upload your monthly file or add records manually to get started.',
  actionLabel = 'Upload Data',
  actionTo = '/upload',
  icon: Icon = Inbox,
}) {
  return (
    <div className="card card-pad text-center">
      <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-3 font-display text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm muted max-w-md mx-auto">{description}</p>
      {actionTo && (
        <div className="mt-4">
          <Link to={actionTo} className="btn-primary">
            {actionLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
