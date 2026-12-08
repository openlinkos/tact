import { CSPProvider as BaseCSPProvider } from '@base-ui/react/csp-provider';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface OpenLinkOSCSPProviderProps {
  children: ReactNode;
  nonce?: string;
  disableStyleElements?: boolean;
  className?: string;
}

export function OpenLinkOSCSPProvider({
  children,
  nonce,
  disableStyleElements = true,
  className,
}: OpenLinkOSCSPProviderProps) {
  return (
    <BaseCSPProvider nonce={nonce} disableStyleElements={disableStyleElements}>
      <div className={cn('root', className)}>{children}</div>
    </BaseCSPProvider>
  );
}

export const CSPProvider = OpenLinkOSCSPProvider;
