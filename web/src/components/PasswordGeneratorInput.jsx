import { useState } from 'react';
import { Eye, EyeSlash, Sparkle } from '@phosphor-icons/react';
import { generateStrongPassword } from '../utils/passwordGenerator.js';

export function PasswordGeneratorInput({
  label = 'Password *',
  value,
  onChange,
  onGenerated,
  required = true,
  minLength = 6,
  placeholder = 'Min 6 characters',
}) {
  const [visible, setVisible] = useState(false);

  const handleAutoGenerate = () => {
    const generated = generateStrongPassword();
    onChange(generated);
    onGenerated?.(generated);
    setVisible(true);
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-slate-700">{label}</label>
        <button
          type="button"
          onClick={handleAutoGenerate}
          className="inline-flex items-center gap-1 rounded-md border border-[#E6D5A9] bg-[#FBF6EA] px-2 py-0.5 text-[11px] font-semibold text-[#8C6A22] transition-colors hover:bg-[#F3E5C2] hover:text-[#0A2240]"
        >
          <Sparkle className="h-3 w-3" weight="duotone" />
          <span>Auto-Generate</span>
        </button>
      </div>
      <div className="flex items-center rounded-lg border border-[#E6E8EC] bg-white pr-2 focus-within:border-[#C89B3C]">
        <input
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg bg-transparent px-3 py-1.5 text-sm text-[#0A2240] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="rounded p-1 text-[#64748B] transition-colors hover:text-[#0A2240]"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeSlash className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
