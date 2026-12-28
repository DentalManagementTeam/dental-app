import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';

const tool = 'inline-flex h-7 min-w-7 items-center justify-center rounded border border-slate-300 bg-white px-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100';

export const MacroDescriptionEditor: React.FC<{ value: string; onChange: (html: string) => void; tokens?: boolean; id?: string; disabled?: boolean; label?: string }> = ({ value, onChange, tokens = true, id, disabled = false, label = 'Description' }) => {
  const editor = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const [picker, setPicker] = useState<'field' | 'group' | null>(null);
  const [choices, setChoices] = useState<string[]>([]);

  useEffect(() => {
    const node = editor.current;
    if (!node || document.activeElement === node) return;
    if (node.innerHTML !== (value || '')) node.innerHTML = value || '';
  }, [value]);

  const remember = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0 && editor.current?.contains(selection.anchorNode)) {
      range.current = selection.getRangeAt(0);
    }
  };

  const restore = () => {
    editor.current?.focus();
    const selection = window.getSelection();
    if (!selection || !range.current) return;
    selection.removeAllRanges();
    selection.addRange(range.current);
  };

  const emit = () => onChange(editor.current?.innerHTML || '');

  const apply = (command: string, commandValue?: string) => {
    restore();
    document.execCommand(command, false, commandValue);
    remember();
    emit();
  };

  const insertToken = (token: string) => {
    restore();
    document.execCommand('insertText', false, token);
    remember();
    emit();
    setPicker(null);
  };

  const openPicker = async (kind: 'field' | 'group') => {
    remember();
    setPicker(kind);
    const result = kind === 'field' ? await api.searchMacroFields('', 1, 100) : await api.searchMacroFieldGroups('', 1, 100);
    setChoices(result.data.map(row => row.name).filter(Boolean));
  };

  return (
    <div className={`overflow-hidden rounded-none border border-slate-400 bg-white ${disabled ? 'bg-slate-50' : ''}`}>
      <div className={`flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-1 ${disabled ? 'pointer-events-none opacity-60' : ''}`} onMouseDown={event => event.preventDefault()}>
        <select className={tool} defaultValue="P" onChange={event => apply('formatBlock', event.target.value)} aria-label="Style">
          <option value="H1">Heading</option>
          <option value="H2">Subheading</option>
          <option value="P">Normal</option>
        </select>
        <select className={tool} defaultValue="Arial" onChange={event => apply('fontName', event.target.value)} aria-label="Font">
          <option value="Arial">Sans Serif</option>
          <option value="Times New Roman">Serif</option>
          <option value="Courier New">Monospace</option>
        </select>
        <button type="button" className={tool} onClick={() => apply('bold')}>B</button>
        <button type="button" className={`${tool} italic`} onClick={() => apply('italic')}>I</button>
        <button type="button" className={`${tool} underline`} onClick={() => apply('underline')}>U</button>
        <label className={tool} title="Text color">A
          <input type="color" className="h-4 w-4 border-0 bg-transparent p-0" onChange={event => apply('foreColor', event.target.value)} />
        </label>
        <label className={tool} title="Highlight">
          <input type="color" className="h-4 w-4 border-0 bg-transparent p-0" defaultValue="#ffff00" onChange={event => apply('backColor', event.target.value)} />
        </label>
        <button type="button" className={tool} onClick={() => apply('insertOrderedList')}>1.</button>
        <button type="button" className={tool} onClick={() => apply('insertUnorderedList')}>•</button>
        <button type="button" className={tool} onClick={() => apply('justifyLeft')}>Left</button>
        <button type="button" className={tool} onClick={() => apply('justifyCenter')}>Center</button>
        <button type="button" className={tool} onClick={() => apply('justifyRight')}>Right</button>
        <button type="button" className={tool} onClick={() => { const url = window.prompt('Link'); if (url) apply('createLink', url); }}>Link</button>
        <button type="button" className={tool} onClick={() => { const url = window.prompt('Image address'); if (url) apply('insertImage', url); }}>Image</button>
        <button type="button" className={tool} onClick={() => apply('formatBlock', 'PRE')}>Code</button>
        <button type="button" className={tool} onClick={() => apply('removeFormat')}>Clear</button>
        {tokens && <button type="button" className={tool} title="Macro fields" onClick={() => openPicker('field')}>MF</button>}
        {tokens && <button type="button" className={tool} title="Macro field groups" onClick={() => openPicker('group')}>MFG</button>}
      </div>
      {picker && (
        <div className="max-h-36 overflow-y-auto border-b border-slate-200 bg-white">
          {choices.length === 0 ? <p className="px-2 py-2 text-xs text-slate-500">No {picker === 'field' ? 'fields' : 'field groups'} yet.</p> : choices.map(name => (
            <button key={name} type="button" className="block w-full px-2 py-1 text-left text-xs hover:bg-[#edf7f2]" onMouseDown={event => event.preventDefault()} onClick={() => insertToken(picker === 'field' ? `[[${name}]]` : `<<${name}>>`)}>{name}</button>
          ))}
        </div>
      )}
      <div
        id={id}
        ref={editor}
        contentEditable={!disabled}
        role="textbox"
        aria-label={label}
        aria-disabled={disabled}
        className={`min-h-64 px-3 py-2 text-sm outline-none ${disabled ? 'bg-slate-50 text-slate-600' : 'text-slate-900'}`}
        onInput={emit}
        onKeyUp={remember}
        onMouseUp={remember}
      />
    </div>
  );
};
