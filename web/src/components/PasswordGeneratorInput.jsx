import { useState } from 'react';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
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
          className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/50 bg-[#FAF6EC] px-2 py-0.5 text-[11px] font-semibold text-[#85662D] transition hover:bg-[#F2E6CA] hover:text-[#0B2545]"
        >
          <Sparkles className="h-3 w-3" />
          <span>Auto-Generate</span>
        </button>
      </div>
      <div className="flex items-center rounded-lg border border-slate-300 bg-white pr-2 focus-within:border-[#C5A059]">
        <input
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg bg-transparent px-3 py-1.5 text-sm text-[#0B2545] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="rounded p-1 text-slate-400 hover:text-[#0B2545]"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
