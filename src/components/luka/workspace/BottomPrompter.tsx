import { FolderOpen, Mic, Plus, Send, Sparkles, Bot, Loader2 } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  placeholder?: string;
  /** Why Luka can't be used right now, shown as the placeholder. Everything in the box is disabled until this clears. */
  lockedReason?: string;
}

/** The workspace message box, in the same style as the Threads composer. */
const BottomPrompter = ({
  placeholder = `Try: "Explain the variance in revenue" or "Run bank reconciliation"`,
  lockedReason,
}: Props) => {
  const disabled = !!lockedReason;
  const [value, setValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Grows with the text, like the Threads box; the style sets the most it can grow
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !isSending && !disabled;

  const handleSend = () => {
    if (!canSend) return;
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      setValue("");
    }, 1500);
  };

  return (
    <div className="la-ws-composer sticky bottom-0 left-0 right-0 z-20">
      <div className="la-composer-wrap lc">
        <div className="la-ws-composer-label">
          <Bot size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>Ask Luka anything about this workspace</span>
        </div>
        <div className={cn("luka-input-wrapper lc-box", disabled && "is-disabled")}>
          <textarea
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={lockedReason ?? placeholder}
            disabled={disabled}
            aria-label="Message Luka"
            rows={1}
            className="luka-input lc-input"
          />
          <div className="la-c-row lc-row">
            <div className="lc-left">
              <button type="button" className="lc-icon" disabled={disabled} title="Add" aria-label="Add">
                <Plus size={18} strokeWidth={1.5} />
              </button>
              <button type="button" className="lc-icon" disabled={disabled} title="Attach files" aria-label="Attach files">
                <FolderOpen size={18} strokeWidth={1.5} />
              </button>
              <div className="luka-model-badge">
                <Sparkles size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Gemini 3 Flash</span>
              </div>
            </div>
            <div className="lc-right">
              <button type="button" className="lc-icon" disabled={disabled} title="Voice" aria-label="Voice">
                <Mic size={18} strokeWidth={1.5} />
              </button>
              <button type="button" className="luka-send-btn enabled lc-send" disabled={!canSend} onClick={handleSend} title="Send" aria-label="Send">
                {isSending ? <Loader2 size={18} strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" /> : <Send size={18} strokeWidth={1.5} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BottomPrompter;
