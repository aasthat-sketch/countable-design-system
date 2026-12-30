import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { XeroReauthContent } from "@/components/XeroReauthContent";

interface XeroReauthDialogProps {
  clientName: string;
  /** Closed with ×, Escape or "Continue to engagement". Leave out to force reauthorizing: there is no other way to close it. */
  onDismiss?: () => void;
}

/**
 * Asks to reauthorize Xero over an engagement's content only. Not a modal Radix dialog, which would also block
 * the left rail and the header: it is drawn in place, over its positioned parent, and EngagementContentGate locks what is behind.
 * It goes away by itself once the connection is reauthorized.
 */
export function XeroReauthDialog({ clientName, onDismiss }: XeroReauthDialogProps) {
  return (
    <DialogPrimitive.Root open modal={false} onOpenChange={next => { if (!next) onDismiss?.(); }}>
      {/* Just under Luka (z-50), which stays usable when the engagement isn't blocked */}
      <div className="absolute inset-0 z-[49] flex overflow-y-auto bg-gray-500/60 p-4 animate-in fade-in-0">
        <DialogPrimitive.Content
          className="relative m-auto w-full max-w-[480px] rounded-[10px] border bg-background px-8 pb-8 pt-10 shadow-lg duration-200 animate-in fade-in-0 zoom-in-95 focus:outline-none"
          // It opens by itself, so focus the dialog rather than a button that a stray Enter would press
          onOpenAutoFocus={e => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onInteractOutside={e => e.preventDefault()}
          onEscapeKeyDown={e => {
            // Escape in a field elsewhere, such as Luka's or the header's search, isn't meant for this
            if (!onDismiss || (e.target as HTMLElement).closest?.("input, textarea, [contenteditable=true]")) e.preventDefault();
          }}
        >
          <XeroReauthContent
            clientName={clientName}
            secondary={onDismiss && { label: "Continue to engagement", onClick: onDismiss }}
            Title={DialogPrimitive.Title}
            Description={DialogPrimitive.Description}
          />
          {onDismiss && (
            <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Root>
  );
}
