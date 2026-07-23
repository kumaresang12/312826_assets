import { useState, useEffect, useCallback } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
}

export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  debounceMs = 300,
}: SearchInputProps) {
  const [inputValue, setInputValue] = useState(value);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const debouncedOnChange = useCallback(
    (() => {
      let timeout: ReturnType<typeof setTimeout>;
      return (val: string) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          onChange(val);
        }, debounceMs);
      };
    })(),
    [onChange, debounceMs]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    debouncedOnChange(val);
  };

  const handleClear = () => {
    setInputValue('');
    onChange('');
  };

  return (
    <div className="search-input-wrapper">
      <Search />
      <input
        type="text"
        className="form-input"
        value={inputValue}
        onChange={handleChange}
        placeholder={placeholder}
      />
      {inputValue && (
        <button
          type="button"
          className="search-clear"
          onClick={handleClear}
          style={{
            position: 'absolute',
            right: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
            color: 'var(--color-gray-400)',
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
