import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({
  className,
  leftIcon,
  rightIcon,
  ...props
}, ref) => {
  return (
    <div className="relative flex items-center w-full">
      {leftIcon && (
        <span className="absolute left-3.5 text-slate-400 pointer-events-none flex items-center">
          {leftIcon}
        </span>
      )}
      <input
        ref={ref}
        className={cn(
          'w-full bg-[#0d121f]/90 border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all font-sans',
          leftIcon && 'pl-10',
          rightIcon && 'pr-10',
          className
        )}
        {...props}
      />
      {rightIcon && (
        <span className="absolute right-3.5 text-slate-400 flex items-center">
          {rightIcon}
        </span>
      )}
    </div>
  );
});

Input.displayName = 'Input';
