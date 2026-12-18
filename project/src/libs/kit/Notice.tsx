import type { ReactNode } from 'react';

export interface NoticeProps {
  children: ReactNode;
  tone?: 'info' | 'warning' | 'danger';
}

// A danger notice reports a failure, so it is announced as an alert. The others are read in place.
export function Notice({ children, tone = 'info' }: NoticeProps) {
  return (
    <div className="kit-notice" data-tone={tone} role={tone === 'danger' ? 'alert' : undefined}>
      {children}
    </div>
  );
}
