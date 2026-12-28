export const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const slipStyles = `
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
  .head { border-bottom: 3px solid #05825D; padding-bottom: 8px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; }
  .head h1 { margin: 0; font-size: 18px; color: #053824; }
  .head .sub { color: #475569; font-size: 11px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; margin-bottom: 14px; }
  .label { color: #64748b; font-size: 10px; text-transform: uppercase; font-weight: bold; }
  .value { font-weight: bold; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th { background: #edf7f2; color: #053824; text-align: left; font-size: 10px; text-transform: uppercase; padding: 6px; border: 1px solid #cbd5e1; }
  td { padding: 6px; border: 1px solid #cbd5e1; vertical-align: top; }
  .note { margin-top: 12px; padding: 8px; border: 1px solid #cbd5e1; background: #f8fafc; }
  .sign { margin-top: 48px; display: flex; justify-content: flex-end; }
  .sign div { border-top: 1px solid #0f172a; padding-top: 4px; min-width: 220px; text-align: center; }
`;

/** Prints a standalone slip through a hidden frame so only the slip is printed. */
export function printSlip(title: string, bodyHtml: string) {
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc || !frame.contentWindow) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(`<!doctype html><html><head><title>${escapeHtml(title)}</title><style>${slipStyles}</style></head><body>${bodyHtml}</body></html>`);
  doc.close();
  frame.contentWindow.focus();
  frame.contentWindow.print();
  setTimeout(() => frame.remove(), 1000);
}
