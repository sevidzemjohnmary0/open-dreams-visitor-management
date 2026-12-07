import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { VisitorStatus } from '../../types/visitor';

interface StatusIndicatorProps {
  status: VisitorStatus;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  if (status === 'Inside') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Inside</span>
      </span>
    );
  }

  if (status === 'Pending Sign-Out') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Pending Sign-Out</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#1E5D9F]" aria-hidden="true" />
      <span>Completed</span>
    </span>
  );
}
