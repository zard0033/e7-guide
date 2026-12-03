// shadcn/ui（base-nova）Command 的骨架，同 design/demos/src/components/ui/command.tsx：cmdk 管鍵盤與選取，
// Base UI Dialog 管開關、焦點、Esc 與捲動鎖。外觀全部由 search.css 依 class 重畫（shadcn 只拿互動骨架，計畫第 1 節）。
// 只有搜尋面板用，所以放在這裡，不放 web/src/ui。
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { Command as CommandPrimitive } from 'cmdk';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/ui/cn.ts';

export function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command" className={cn('command', className)} {...props} />;
}

export function CommandDialog({
  title, description, children, className, overlayClassName, finalFocus, initialFocus, ...props
}: Omit<DialogPrimitive.Root.Props, 'children'> & {
  title: string;
  description: string;
  className?: string;
  overlayClassName?: string;
  finalFocus?: DialogPrimitive.Popup.Props['finalFocus'];
  initialFocus?: DialogPrimitive.Popup.Props['initialFocus'];
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root {...props}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop data-slot="dialog-overlay" className={cn('dialog-overlay', overlayClassName)} />
        <DialogPrimitive.Popup data-slot="dialog-content" className={cn('dialog-content', className)} finalFocus={finalFocus} initialFocus={initialFocus}>
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">{description}</DialogPrimitive.Description>
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export const DialogClose = DialogPrimitive.Close;

export function CommandInput({ className, ...props }: ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="command-input-wrapper">
      <CommandPrimitive.Input data-slot="command-input" className={cn('command-input', className)} {...props} />
    </div>
  );
}

export function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List data-slot="command-list" className={cn('command-list', className)} {...props} />;
}

export function CommandGroup({ className, ...props }: ComponentProps<typeof CommandPrimitive.Group>) {
  return <CommandPrimitive.Group data-slot="command-group" className={cn('command-group', className)} {...props} />;
}

export function CommandItem({ className, ...props }: ComponentProps<typeof CommandPrimitive.Item>) {
  return <CommandPrimitive.Item data-slot="command-item" className={cn('command-item', className)} {...props} />;
}
