/**
 * Answer choices for `predict_output`.
 *
 * No code runs for this type — the server holds the answer and validates it
 * (docs/01-game-specs.md §18). That makes it the cheat-resistant half of the
 * game, and the half that needs no editor at all, which is also why it is the
 * best type on a phone.
 */
export const ChoiceList = ({
  options,
  selected,
  disabled,
  onSelect,
}: {
  options: string[];
  selected: number | null;
  disabled: boolean;
  onSelect: (index: number) => void;
}) => (
  <ul className="flex flex-col gap-2">
    {options.map((option, index) => {
      const active = selected === index;
      return (
        <li key={option}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSelect(index)}
            className={`flex w-full items-center gap-3 rounded border px-3 py-3 text-left font-mono text-sm transition-colors ${
              active
                ? 'border-[#d93900] bg-[#d93900]/10 text-gray-900 dark:text-white'
                : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-gray-400 dark:hover:border-gray-500'
            } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
          >
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
              {String.fromCharCode(65 + index)}
            </span>
            <span>{option}</span>
          </button>
        </li>
      );
    })}
  </ul>
);
