import { TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * Tells the user, in a workspace, to reauthorize Xero in the engagement itself (see getXeroConnectionState). Luka never asks for it here,
 * so this has no buttons or links, and doesn't name the engagement. It is a message from Luka: put her mark on its left. It fills the message column. Threads has LukaXeroReply.
 * Luka's panel is light in dark mode too, so the colours are fixed.
 */
export function LukaXeroActionRequired() {
  return (
    <div className="w-full rounded-[12px] border border-l-4 border-amber-200 border-l-amber-500 bg-white px-5 py-4 text-left text-[15px] font-normal leading-6 text-[#101828]">
      <div className="flex items-center gap-2">
        <TriangleAlert className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <Badge variant="warning">Action required</Badge>
      </div>
      <p className="mt-3 text-[16px] font-semibold text-[#132439]">Reauthorization required</p>
      <p className="mt-1">Xero permissions for this engagement have changed. Luka can't work on it until it's reauthorized.</p>
      <ol className="mt-3 list-decimal space-y-1 pl-5">
        <li>Click the Engagements icon in the left menu.</li>
        <li>Open this engagement and click Reauthorize in the popup.</li>
        <li>Come back here and continue.</li>
      </ol>
    </div>
  );
}
