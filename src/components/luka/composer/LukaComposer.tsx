import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, Bookmark, BookmarkCheck, Copy, FileText, Mic, Paperclip, RotateCcw, Square, Undo2, Wand2, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/luka/LukaTooltip";
import { cn } from "@/lib/utils";
import { enhancePrompt as defaultEnhance, type EnhanceContext, type EnhanceResult } from "./enhancePrompt";
import "./luka-composer.css";

/**
 * Luka's composer with Enhance prompt (proposal).
 * One prompt box: Attach on the left; Enhance, Mic and Send on the right.
 * Enhance never sends: the result always lands in the box (or a preview for long drafts) and stays editable.
 */
export type ComposerState = "idle" | "enhancing" | "rewritten" | "preview" | "failed" | "question";

type Snapshot = { text: string; start: number; end: number };

export type LukaComposerProps = {
  context: { client?: string; period?: string };
  attachments?: string[];
  onRemoveAttachment?: (name: string) => void;
  onAttach?: () => void;
  onSend?: (text: string) => void;
  initialDraft?: string;
  /** Controlled text (the live page keeps its own input state) */
  value?: string;
  onValueChange?: (v: string) => void;
  /** The page's textarea ref (focus, slash menu) */
  inputRef?: React.MutableRefObject<HTMLTextAreaElement | null>;
  /** Runs after Undo's ⌘Z; when given, the page owns Enter (send, slash menu) */
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  /** A reply is running: Send becomes Stop */
  running?: boolean;
  onStop?: () => void;
  /** Menu opened by Attach (upload, repository, connectors), anchored to the button */
  attachMenu?: React.ReactNode;
  attachOpen?: boolean;
  attachWrapRef?: React.Ref<HTMLDivElement>;
  /** Rendered above the box, e.g. the "/" prompt menu */
  children?: React.ReactNode;
  /** Swap point for the real API */
  enhance?: (draft: string, ctx: EnhanceContext, opts: { signal?: AbortSignal; attempt?: number }) => Promise<EnhanceResult>;
  disclaimer?: string;
  placeholder?: string;
  /** Why Luka can't be used right now, shown as the placeholder. The box is disabled and its draft kept, hidden, until this clears */
  lockedReason?: string;
};

const LINE = 22; // px, one line of the prompt
const MAX_LINES = 6;
const SHORT_LINES = 2;
const SAVED_KEY = "luka-saved-prompts-v1"; // demo store; the "/" prompt library can read it later

export type SavedPrompt = { name: string; text: string; client?: string; savedAt: string };
export function loadSavedPrompts(): SavedPrompt[] {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); } catch { return []; }
}
const defaultName = (t: string) => {
  const words = t.replace(/\s+/g, " ").trim().split(" ").slice(0, 5).join(" ").replace(/[.,:;]+$/, "");
  return words;
}; // drafts up to ~2 lines are rewritten in place; longer ones get a preview

export function LukaComposer({
  context,
  attachments = [],
  onRemoveAttachment,
  onAttach,
  onSend,
  initialDraft = "",
  value,
  onValueChange,
  inputRef,
  onKeyDown,
  running = false,
  onStop,
  attachMenu,
  attachOpen,
  attachWrapRef,
  children,
  enhance = defaultEnhance,
  disclaimer = "Always review what Luka prepares",
  placeholder = "Ask Luka anything",
  lockedReason,
}: LukaComposerProps) {
  const disabled = !!lockedReason;
  const [innerText, setInnerText] = useState(initialDraft);
  const controlled = value !== undefined;
  const text = controlled ? value : innerText;
  const setText = (v: string) => { if (!controlled) setInnerText(v); onValueChange?.(v); };
  const [state, setState] = useState<ComposerState>("idle");
  const [status, setStatus] = useState(""); // aria-live
  const [preview, setPreview] = useState<string | null>(null);
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [copied, setCopied] = useState(false);
  // Save prompt: name it, then Save or Cancel
  const [saving, setSaving] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [savedText, setSavedText] = useState<string | null>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const saveNameRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const setTaRef = (el: HTMLTextAreaElement | null) => { taRef.current = el; if (inputRef) inputRef.current = el; };
  const wandRef = useRef<HTMLButtonElement>(null);
  const replaceRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const answerRef = useRef<HTMLInputElement>(null);
  const original = useRef<Snapshot | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const attempt = useRef(0);

  const ctx: EnhanceContext = { client: context.client, period: context.period, files: attachments };
  const contextLine = [context.client, context.period].filter(Boolean).join(" · ");

  // Grow with the text up to 6 lines, then scroll
  const resize = useCallback(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    const cs = getComputedStyle(el);
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const max = LINE * MAX_LINES + pad;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, []);
  useLayoutEffect(resize, [text, lockedReason, resize]);
  // The page cleared the box (sent): back to idle
  useEffect(() => {
    if (controlled && !value && (state === "rewritten" || state === "failed")) { original.current = null; setSaving(false); setState("idle"); }
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const lineCount = () => {
    const el = taRef.current;
    if (!el) return 1;
    const cs = getComputedStyle(el);
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    return Math.round((el.scrollHeight - pad) / LINE);
  };

  const run = useCallback(async (draft: string, opts: { asPreview?: boolean } = {}) => {
    const el = taRef.current;
    if (!draft.trim()) return;
    if (!original.current) original.current = { text: draft, start: el?.selectionStart ?? draft.length, end: el?.selectionEnd ?? draft.length };
    const asPreview = opts.asPreview ?? lineCount() > SHORT_LINES;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    attempt.current += 1;
    setState("enhancing");
    setStatus("Enhancing prompt");
    try {
      const res = await enhance(draft, ctx, { signal: ac.signal, attempt: attempt.current });
      if (ac.signal.aborted) return;
      if (res.kind === "question") {
        setQuestion(res.question);
        setState("question");
        setStatus(`Luka asks: ${res.question}`);
        requestAnimationFrame(() => answerRef.current?.focus());
        return;
      }
      if (asPreview) {
        setPreview(res.text);
        setState("preview");
        setStatus("Enhanced prompt ready to review");
        requestAnimationFrame(() => replaceRef.current?.focus());
      } else {
        setText(res.text);
        setState("rewritten");
        setStatus("Prompt enhanced. Undo is available.");
        requestAnimationFrame(() => { const t = taRef.current; if (t) { t.focus(); t.setSelectionRange(res.text.length, res.text.length); } });
      }
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return;
      setState("failed");
      setStatus("Couldn't enhance the prompt. Your draft is unchanged.");
      requestAnimationFrame(() => retryRef.current?.focus());
    }
  }, [enhance, ctx.client, ctx.period, attachments.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const startEnhance = () => { attempt.current = 0; original.current = null; run(text); };

  const cancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    original.current = null;
    setState("idle");
    setStatus("Enhance cancelled");
    requestAnimationFrame(() => wandRef.current?.focus());
  };

  const undo = () => {
    const snap = original.current;
    if (!snap) return;
    setText(snap.text);
    original.current = null;
    setState("idle");
    setStatus("Original prompt restored");
    requestAnimationFrame(() => { const t = taRef.current; if (t) { t.focus(); t.setSelectionRange(snap.start, snap.end); } });
  };

  const closeAside = (msg?: string) => {
    setPreview(null);
    setQuestion(null);
    setAnswer("");
    original.current = state === "rewritten" ? original.current : null;
    setState("idle");
    if (msg) setStatus(msg);
    requestAnimationFrame(() => taRef.current?.focus());
  };

  const replace = () => {
    if (!preview) return;
    const next = preview;
    setPreview(null);
    setText(next);
    setState("rewritten");
    setStatus("Prompt replaced. Undo is available.");
    requestAnimationFrame(() => { const t = taRef.current; if (t) { t.focus(); t.setSelectionRange(next.length, next.length); } });
  };

  const saveSource = () => (state === "preview" ? preview ?? "" : text).trim();
  const isSaved = !!savedText && savedText === saveSource();

  const openSave = () => {
    setSaveName(defaultName(saveSource()));
    setSaving(true);
    setStatus("Name this prompt");
    requestAnimationFrame(() => { const el = saveNameRef.current; if (el) { el.focus(); el.select(); } });
  };
  const cancelSave = () => {
    setSaving(false);
    setStatus("Save cancelled");
    requestAnimationFrame(() => saveRef.current?.focus());
  };
  const confirmSave = () => {
    const name = saveName.trim();
    const body = saveSource();
    if (!name || !body) return;
    const list = loadSavedPrompts().filter((p) => p.name !== name);
    list.unshift({ name, text: body, client: context.client, savedAt: new Date().toISOString() });
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch { /* demo */ }
    setSavedText(body);
    setSaving(false);
    setStatus(`Saved as ${name}`);
    requestAnimationFrame(() => saveRef.current?.focus());
  };

  const copy = async () => {
    if (!preview) return;
    try { await navigator.clipboard.writeText(preview); } catch { /* demo */ }
    setCopied(true);
    setStatus("Copied");
    setTimeout(() => setCopied(false), 1500);
  };

  const submitAnswer = () => {
    const a = answer.trim();
    if (!a) return;
    const draft = `${text.trim()}: ${a}`;
    setQuestion(null);
    setAnswer("");
    original.current = null;
    run(draft, { asPreview: false });
  };

  // Esc cancels enhancing / closes the preview or question
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (saving) { e.preventDefault(); cancelSave(); return; }
      if (state === "enhancing") { e.preventDefault(); cancel(); }
      else if (state === "preview") { e.preventDefault(); closeAside("Preview closed"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const send = () => {
    const t = text.trim();
    if (!t || disabled) return;
    onSend?.(t);
    if (!controlled) setInnerText("");
    original.current = null;
    setSaving(false);
    setState("idle");
  };

  const onTextKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (state === "rewritten" && (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      undo();
      return;
    }
    if (state === "enhancing" && e.key === "Enter") { e.preventDefault(); return; }
    if (onKeyDown) {
      onKeyDown(e);
      if (e.defaultPrevented && e.key === "Enter" && !e.shiftKey) { original.current = null; setSaving(false); if (state === "rewritten") setState("idle"); }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
  };

  const onChange = (v: string) => {
    setText(v);
    if (saving && state === "rewritten") setSaving(false);
    // Typing after a rewrite turns Undo back into the wand; a failure message clears
    if (state === "rewritten" || state === "failed") { original.current = null; setState("idle"); }
  };

  const busy = state === "enhancing";
  const hasDraft = !!text.trim();

  const iconBtn = (label: string, tip: string, icon: React.ReactNode, onClick: () => void, opts: { ref?: React.Ref<HTMLButtonElement>; className?: string; disabled?: boolean; pressed?: boolean } = {}) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <button ref={opts.ref} type="button" className={cn("lc-icon", opts.className)} aria-label={label} onClick={onClick} disabled={disabled || opts.disabled} aria-pressed={opts.pressed}>
          {icon}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} className="la-tooltip">{tip}</TooltipContent>
    </Tooltip>
  );

  // Save prompt: one name field, Save or Cancel
  const saveForm = saving && (
          <form className="lc-save" onSubmit={(e) => { e.preventDefault(); confirmSave(); }}>
            <input ref={saveNameRef} className="lc-answer" value={saveName} onChange={(e) => setSaveName(e.target.value)} aria-label="Prompt name" placeholder="Name" autoComplete="off" />
            <button type="button" className="lc-text-btn" onClick={cancelSave}>Cancel</button>
            <button type="submit" className="lc-primary" disabled={!saveName.trim()}>Save</button>
          </form>
  );

  return (
    <div className="la-composer-wrap lc" data-state={state}>
      {!disabled && children}
      <div className="sr-only" role="status" aria-live="polite">{status}</div>

      {/* Long drafts: the rewrite is a preview; the original stays in the box until Replace */}
      {!disabled && state === "preview" && preview && (
        <div className="lc-preview" role="region" aria-label="Enhanced prompt">
          <p className="lc-preview-text">{preview}</p>
          {saveForm}
          <div className="lc-preview-acts">
            {iconBtn("Close preview", "Close", <X size={18} strokeWidth={1.5} />, () => closeAside("Preview closed"), { className: "lc-preview-x" })}
            <span className="lc-spacer" />
            {iconBtn("Try again", "Try again", <RotateCcw size={18} strokeWidth={1.5} />, () => run(original.current?.text ?? text, { asPreview: true }))}
            {iconBtn(isSaved ? "Saved" : "Save prompt", isSaved ? "Saved" : "Save prompt", isSaved ? <BookmarkCheck size={18} strokeWidth={1.5} /> : <Bookmark size={18} strokeWidth={1.5} />, openSave, { ref: saveRef, disabled: isSaved || saving })}
            {iconBtn(copied ? "Copied" : "Copy", copied ? "Copied" : "Copy", <Copy size={18} strokeWidth={1.5} />, copy)}
            <button ref={replaceRef} type="button" className="lc-primary" onClick={replace}>Replace</button>
          </div>
        </div>
      )}

      <div className={cn("luka-input-wrapper lc-box", busy && "is-busy", disabled && "is-disabled")}>
        {!disabled && state !== "preview" && saveForm}

        {/* Too vague: one short question instead of guessing */}
        {!disabled && state === "question" && question && (
          <form className="lc-question" onSubmit={(e) => { e.preventDefault(); submitAnswer(); }}>
            <label className="lc-question-q" htmlFor="lc-answer">{question}</label>
            <div className="lc-question-row">
              <input id="lc-answer" ref={answerRef} className="lc-answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Answer" autoComplete="off" />
              {iconBtn("Answer", "Answer", <ArrowUp size={18} strokeWidth={1.75} />, submitAnswer, { disabled: !answer.trim() })}
              <button type="button" className="lc-text-btn" onClick={() => closeAside("Question skipped")}>Skip</button>
            </div>
          </form>
        )}

        {attachments.length > 0 && (
          <ul className="lc-files" aria-label="Attached files">
            {attachments.map((f) => (
              <li key={f} className="lc-file">
                <FileText size={16} strokeWidth={1.5} aria-hidden="true" />
                <span className="lc-file-name">{f}</span>
                {iconBtn(`Remove ${f}`, "Remove", <X size={14} strokeWidth={1.75} />, () => onRemoveAttachment?.(f), { className: "lc-file-x", disabled: busy })}
              </li>
            ))}
          </ul>
        )}

        <textarea
          ref={setTaRef}
          className="luka-input lc-input"
          value={disabled ? "" : text}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onTextKeyDown}
          placeholder={lockedReason ?? placeholder}
          rows={1}
          readOnly={busy}
          aria-busy={busy || undefined}
          aria-label="Message Luka"
        />

        <div className="la-c-row lc-row">
          <div className="lc-left">
            <div ref={attachWrapRef} className="lc-attach">
              {iconBtn("Attach files", "Attach", <Paperclip size={18} strokeWidth={1.5} />, () => onAttach?.(), { pressed: attachMenu ? !!attachOpen : undefined })}
              {!disabled && attachMenu}
            </div>
            {contextLine && <span className="lc-context" title={contextLine}>{contextLine}</span>}
          </div>
          <div className="lc-right">
            {!disabled && state === "failed" && (
              <span className="lc-fail">
                Couldn't enhance
                <button ref={retryRef} type="button" className="lc-text-btn" onClick={() => run(original.current?.text ?? text)}>Retry</button>
              </span>
            )}
            {state === "rewritten" &&
              iconBtn(isSaved ? "Saved" : "Save prompt", isSaved ? "Saved" : "Save prompt", isSaved ? <BookmarkCheck size={18} strokeWidth={1.5} /> : <Bookmark size={18} strokeWidth={1.5} />, openSave, { ref: saveRef, disabled: isSaved || saving })}
            {state === "rewritten"
              ? iconBtn("Undo enhance", "Undo  ⌘Z", <Undo2 size={18} strokeWidth={1.5} />, undo, { ref: wandRef })
              : busy
                ? iconBtn("Cancel enhance", "Cancel  Esc", <Wand2 size={18} strokeWidth={1.5} />, cancel, { ref: wandRef, className: "is-enhancing" })
                : iconBtn("Enhance prompt", "Enhance", <Wand2 size={18} strokeWidth={1.5} />, startEnhance, { ref: wandRef, disabled: !hasDraft || state === "question" })}
            {iconBtn("Dictate", "Dictate", <Mic size={18} strokeWidth={1.5} />, () => {})}
            <Tooltip>
              <TooltipTrigger asChild>
                {running ? (
                  <button type="button" className="luka-send-btn enabled is-stop lc-send" aria-label="Stop" onClick={() => onStop?.()}>
                    <Square size={12} strokeWidth={0} fill="currentColor" />
                  </button>
                ) : (
                  <button type="button" className="luka-send-btn enabled lc-send" aria-label="Send" disabled={disabled || !hasDraft || busy} onClick={send}>
                    <ArrowUp size={18} strokeWidth={1.75} />
                  </button>
                )}
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={6} className="la-tooltip">{running ? "Stop" : "Send"}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="la-hint">{disclaimer}</div>
    </div>
  );
}

export default LukaComposer;
