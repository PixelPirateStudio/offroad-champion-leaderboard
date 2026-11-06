import React, { useRef, useEffect, ClipboardEvent, KeyboardEvent } from 'react';

interface OTPInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  length?: number;
}

export default function OTPInput({ value, onChange, disabled = false, length = 6 }: OTPInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Sync individual box values from the controlled `value` prop
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  useEffect(() => {
    // Auto-focus first empty box on mount
    const firstEmpty = digits.findIndex((d) => d === '');
    const focusIdx = firstEmpty === -1 ? length - 1 : firstEmpty;
    inputRefs.current[focusIdx]?.focus();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDigit = (index: number, char: string) => {
    const newDigits = [...digits];
    newDigits[index] = char;
    onChange(newDigits.join(''));
  };

  const handleChange = (index: number, raw: string) => {
    // Accept only digits
    const digit = raw.replace(/\D/g, '').slice(-1);
    updateDigit(index, digit);
    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        updateDigit(index, '');
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
        updateDigit(index - 1, '');
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    const newDigits = [...digits];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    onChange(newDigits.join(''));
    // Focus last filled box or next empty
    const focusIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div
      role="group"
      aria-label="One-time verification code"
      className="flex gap-3 justify-center"
    >
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => { inputRefs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          pattern="\d{1}"
          maxLength={1}
          value={digit}
          aria-label={`Digit ${i + 1} of ${length}`}
          disabled={disabled}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={[
            'w-12 h-14 text-center text-2xl font-bold rounded-lg border',
            'bg-[#0E0A1B] text-white',
            'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent',
            digit
              ? 'border-purple-500'
              : 'border-purple-900/30',
            disabled ? 'opacity-50 cursor-not-allowed' : '',
          ].join(' ')}
        />
      ))}
    </div>
  );
}
