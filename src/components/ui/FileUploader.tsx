import React, { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

export interface FileUploaderProps {
  onFiles: (files: File[]) => void;
  /** Same syntax as the input accept attribute, for example "image/*,.pdf". */
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
  disabled?: boolean;
  label?: string;
}

function matchesAccept(file: File, accept: string): boolean {
  const rules = accept.split(',').map(rule => rule.trim().toLowerCase()).filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some(rule => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  onFiles,
  accept = '',
  multiple = false,
  maxSizeMb = 25,
  disabled = false,
  label = 'Drop a file here or click to browse',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list).slice(0, multiple ? undefined : 1);
    const wrongType = files.find(file => !matchesAccept(file, accept));
    if (wrongType) return setError(`${wrongType.name} is not an allowed file type.`);
    const tooLarge = files.find(file => file.size > maxSizeMb * 1024 * 1024);
    if (tooLarge) return setError(`${tooLarge.name} is larger than ${maxSizeMb} MB.`);
    setError('');
    onFiles(files);
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => { event.preventDefault(); setDragging(false); if (!disabled) handleFiles(event.dataTransfer.files); }}
        className={`flex w-full flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed px-3 py-5 text-xs font-semibold transition-colors disabled:opacity-50 ${dragging ? 'border-[#05825D] bg-[#edf7f2] text-[#05825D]' : 'border-[#8fd4ae] bg-white text-[#053824] hover:bg-[#f7fff9]'}`}
      >
        <UploadCloud size={20} className="text-[#05825D]" />
        {label}
        <span className="font-normal text-slate-500">Max {maxSizeMb} MB{accept ? ` Â· ${accept}` : ''}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={accept || undefined}
        multiple={multiple}
        onChange={event => { handleFiles(event.target.files); event.target.value = ''; }}
      />
      {error && <p className="mt-1 text-[11px] font-semibold text-rose-700">{error}</p>}
    </div>
  );
};
