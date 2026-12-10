/**
 * Ask Luka feature flag for the "frame" baseline.
 *
 * One switch for the features held back from this build. The code stays in
 * place; with the flag off, every button and entry point for them is hidden:
 *
 * - Excel editing: the workpaper grid in the file preview is read only
 * - Word editing: the Edit menu (Edit manually / Tell Luka) in document previews
 * - Quick edit bar under the workpaper preview
 * - Usage row in the rail footer and its credits popover
 * - Thread Details button and the Details side panel
 * - Thread search in the rail and the collapsed rail flyout
 * - TB mapping question cards in the "Trial balance mapping FY2025" thread
 * - Chat clean-up: "Worked for" lines, finished step lists, source lines,
 *   file cards, reference chips, prompt chips and reply cards are hidden, so
 *   messages are plain text and tables (CSS, via the .la-frame class)
 * - Model picker shows modes (Auto, Fast, Deep thinking), no vendor or model names
 * - The line under the composer reads "Luka can make mistakes. Always review what I present."
 *
 * Set to true to bring them all back.
 */
export const LUKA_EXTRAS = false;
