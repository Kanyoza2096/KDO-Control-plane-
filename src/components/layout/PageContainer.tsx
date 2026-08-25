import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { LiveSystemTelemetryBar } from '../ui/LiveSystemIndicators';

export interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
  hideTelemetryBar?: boolean;
}

export function PageContainer({ children, className, hideTelemetryBar = false }: PageContainerProps) {
  return (
    <div className="flex-1 w-full flex flex-col min-h-0">
      {!hideTelemetryBar && <LiveSystemTelemetryBar />}
      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className={cn('flex-1 w-full max-w-[1600px] mx-auto p-4 md:p-6 space-y-6', className)}
      >
        {children}
      </motion.main>
    </div>
  );
}

