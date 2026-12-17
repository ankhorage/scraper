declare global {
  var __ankhorageScraperSplitSelectorList: (selector: string) => string[];
}

/*** Install top-level comma splitting for selector lists in the browser context. */
export const installBrowserSelectorList = (): void => {
  interface State {
    readonly current: string;
    readonly depth: number;
    readonly escaped: boolean;
    readonly parts: readonly string[];
    readonly quote: null | string;
  }
  const next = (state: State, character: string): State => {
    const current = state.current + character;
    if (state.escaped) return { ...state, current, escaped: false };
    if (character === '\\') return { ...state, current, escaped: true };
    if (state.quote !== null) {
      return { ...state, current, quote: character === state.quote ? null : state.quote };
    }
    if (character === '"' || character === "'") return { ...state, current, quote: character };
    if ('(['.includes(character)) return { ...state, current, depth: state.depth + 1 };
    if (')]'.includes(character)) return { ...state, current, depth: state.depth - 1 };
    if (character === ',' && state.depth === 0) {
      return { ...state, current: '', parts: [...state.parts, state.current] };
    }
    return { ...state, current };
  };
  globalThis.__ankhorageScraperSplitSelectorList = (selector) => {
    const initial: State = { current: '', depth: 0, escaped: false, parts: [], quote: null };
    const final = [...selector].reduce(next, initial);
    return [...final.parts, final.current].map((part) => part.trim()).filter((part) => part !== '');
  };
};
