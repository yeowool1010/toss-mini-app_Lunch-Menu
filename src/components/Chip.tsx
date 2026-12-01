interface ChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

export function Chip({ label, selected, onClick }: ChipProps) {
  return (
    <button type="button" className={`chip${selected ? ' chip--on' : ''}`} aria-pressed={selected} onClick={onClick}>
      {label}
    </button>
  );
}
