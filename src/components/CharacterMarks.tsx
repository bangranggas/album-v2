/**
 * Decorative illustrated character marks (DESIGN.md).
 * Purely visual punctuation — never carries information or interactive controls.
 */
export function CharacterMarks() {
  return (
    <div className="flex items-center" aria-hidden="true">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#097fe8] bg-white transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:z-10 hover:-translate-y-1 hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <circle cx="9" cy="10" r="1.5" fill="#111" />
          <circle cx="15" cy="10" r="1.5" fill="#111" />
          <path
            d="M8.5 14.5c1.2 1.6 5.8 1.6 7 0"
            stroke="#111"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="-ml-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#f64932] bg-white transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:z-10 hover:-translate-y-1 hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M7.5 10.5l2-1.5 1 1.5"
            stroke="#111"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="15" cy="10" r="1.5" fill="#111" />
          <path
            d="M9 15c1.5 1 4.5 1 6 0"
            stroke="#111"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="-ml-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#ffb110] bg-white transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:z-10 hover:-translate-y-1 hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <circle cx="9" cy="10" r="1.5" fill="#111" />
          <circle cx="15" cy="10" r="1.5" fill="#111" />
          <circle cx="12" cy="15" r="1.8" fill="#f64932" />
        </svg>
      </span>
      <span className="-ml-2 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#62aef0] bg-white transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:z-10 hover:-translate-y-1 hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <circle cx="9" cy="11" r="1.4" fill="#111" />
          <circle cx="15" cy="11" r="1.4" fill="#111" />
          <path
            d="M9 15.5c1.5 1.2 4.5 1.2 6 0"
            stroke="#111"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </div>
  );
}
