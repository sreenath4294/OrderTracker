// A row of toggle buttons for choosing one option. options: [{ value, label }].
export default function SegmentedControl({ label, options, value, onChange, error, id }) {
  return (
    <div>
      {label && (
        <p id={id ? `${id}-label` : undefined} className="field-label">
          {label}
        </p>
      )}
      <div
        role="radiogroup"
        aria-labelledby={id ? `${id}-label` : undefined}
        className="grid rounded-lg border border-rime bg-white p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={`min-h-touch rounded-md px-3 text-base font-semibold transition-colors ${
                selected ? 'bg-cold text-white' : 'text-ink hover:bg-frost'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
