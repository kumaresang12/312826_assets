import { BASE } from "../api-client";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
}: SearchInputProps) {
  return (
    <div className="search-input-wrapper">
      <img
        src={`${BASE}/icons/svg.svg`}
        alt=""
        className="search-icon"
        width="16"
        height="16"
      />
      <input
        type="text"
        className="search-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
