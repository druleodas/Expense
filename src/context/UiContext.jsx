import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { currentMonthIST } from '../lib/dates';

const UiContext = createContext(null);

export function UiProvider({ openAdd, openIncentive, children }) {
  const [month, setMonth] = useState(currentMonthIST());
  const [toastState, setToastState] = useState(null);
  const timer = useRef();

  const toast = useCallback((title, sub = '', ms = 4500) => {
    clearTimeout(timer.current);
    setToastState({ title, sub });
    timer.current = setTimeout(() => setToastState(null), ms);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const value = useMemo(() => ({ month, setMonth, toast, openAdd, openIncentive }), [month, toast, openAdd, openIncentive]);
  return (
    <UiContext.Provider value={value}>
      {children}
      {toastState && (
        <div role="status" className="fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[60] mx-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-ink px-4 py-3 text-paper shadow-xl dark:bg-paper dark:text-ink">
          <p className="font-semibold">{toastState.title}</p>
          {toastState.sub && <p className="text-sm opacity-80">{toastState.sub}</p>}
        </div>
      )}
    </UiContext.Provider>
  );
}
export const useUi = () => useContext(UiContext);
