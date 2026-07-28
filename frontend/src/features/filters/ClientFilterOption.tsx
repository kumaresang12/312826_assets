interface ClientFilterOptionProps {
  label: string;
  checked: boolean;
  onChange: () => void;
}

export function ClientFilterOption({ label, checked, onChange }: ClientFilterOptionProps) {
  return (
    <label className="client-filter-option">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}
