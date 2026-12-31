import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XeroReauthContent } from "@/components/XeroReauthContent";

interface XeroReauthDialogProps {
  clientName: string;
}

/**
 * Asks to reauthorize Xero over an engagement's content only. Not a modal Radix dialog, which would also block
 * the left rail and the header: it is drawn in place, over its positioned parent, and EngagementContentGate locks what is behind.
 * It can't be closed: it goes away by itself once the connection is reauthorized, or when the user leaves the engagement.
 */
export function XeroReauthDialog({ clientName }: XeroReauthDialogProps) {
  return (
    <DialogPrimitive.Root open modal={false}>
      {/* Just under Luka (z-50). Overlay and shadow are Angular Material's, as in production */}
      <div className="absolute inset-0 z-[49] flex overflow-y-auto bg-black/[0.32] p-4 animate-in fade-in-0">
        <DialogPrimitive.Content
          className="relative m-auto w-full max-w-[400px] rounded-[16px] bg-background p-6 shadow-[0_11px_15px_-7px_rgba(0,0,0,0.2),0_24px_38px_3px_rgba(0,0,0,0.14),0_9px_46px_8px_rgba(0,0,0,0.12)] duration-200 animate-in fade-in-0 zoom-in-95 focus:outline-none"
          // It opens by itself, so focus the dialog rather than a button that a stray Enter would press
          onOpenAutoFocus={e => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onInteractOutside={e => e.preventDefault()}
          onEscapeKeyDown={e => e.preventDefault()}
        >
          <XeroReauthContent
            clientName={clientName}
            Title={DialogPrimitive.Title}
            Description={DialogPrimitive.Description}
          />
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Root>
  );
}
