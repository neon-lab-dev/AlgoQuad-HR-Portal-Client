import { useEffect, useRef, useState } from "react";
import { BiChevronDown } from "react-icons/bi";

type TRatingOption = {
  label: string;
  value: string;
};

type TRatingFilterProps = {
  ratingFilter: string;
  setRatingFilter: (value: string) => void;
  setPage: (page: number) => void;
  options: TRatingOption[];
  min?: number;
  max?: number;
  placeholder?: string;
};

const RatingFilter = ({
  ratingFilter,
  setRatingFilter,
  setPage,
  options,
  min = 0,
  max = 10,
  placeholder = "Rating",
}: TRatingFilterProps) => {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setError("");
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setError("");
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  const selectedLabel =
    options.find((o) => o.value === ratingFilter)?.label ?? "";

  const commitTyped = () => {
    if (typed === "") {
      setRatingFilter("");
      setPage(1);
      setOpen(false);
      return;
    }
    const num = parseFloat(typed);
    if (isNaN(num) || num < min || num > max) {
      setError(`Enter a value between ${min} and ${max}`);
      return;
    }
    setRatingFilter(typed);
    setPage(1);
    setError("");
    setOpen(false);
  };

  const handleOptionSelect = (value: string) => {
    setRatingFilter(value);
    setTyped("");
    setError("");
    setPage(1);
    setOpen(false);
  };

  const displayText = ratingFilter
    ? selectedLabel || `Rating: ${ratingFilter}`
    : placeholder;

  return (
    <div ref={ref} className="relative w-full sm:w-48">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 py-2 px-3 border border-gray-300 rounded-lg bg-white text-sm text-neutral-40 focus:ring-1 focus:ring-primary-10 focus:outline-none cursor-pointer"
      >
        <span className="truncate">{displayText}</span>
        <BiChevronDown
          className={`size-4 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute z-30 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg overflow-hidden">
          {/* Typed rating input INSIDE the dropdown */}
          <div className="p-2 border-b border-gray-200">
            <input
              type="number"
              inputMode="decimal"
              min={min}
              max={max}
              step={0.1}
              placeholder="Type rating…"
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                if (error) setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitTyped();
                }
              }}
              className="w-full py-1.5 px-2 border border-gray-300 rounded-md text-sm text-neutral-40 focus:ring-1 focus:ring-primary-10 focus:outline-none"
              autoFocus
            />
            {error && <p className="mt-1 text-[11px] text-red-500">{error}</p>}
            <button
              type="button"
              onClick={commitTyped}
              className="mt-2 w-full py-1.5 bg-primary-10 text-white text-xs font-medium rounded-md hover:opacity-90 transition-opacity"
            >
              Apply
            </button>
          </div>

          {/* Options list */}
          <ul className="max-h-48 overflow-y-auto custom-scrollbar">
            {options.map((r) => (
              <li key={r.value}>
                <button
                  type="button"
                  onClick={() => handleOptionSelect(r.value)}
                  className={`w-full text-left px-3 py-2 text-sm text-neutral-40 hover:bg-gray-100 transition-colors ${
                    ratingFilter === r.value ? "bg-gray-50 font-semibold" : ""
                  }`}
                >
                  {r.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default RatingFilter;
