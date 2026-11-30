import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, query, orderBy, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { monthIncome } from '../lib/stats';
import { useAuth } from './AuthContext';

const DataContext = createContext(null);
const EST = { serverTimestamps: 'estimate' }; // pending writes show instantly with a local time
const DEFAULT_PREFS = { currency: 'INR', theme: 'light', notificationsEnabled: false, reminderTimes: [], timezone: 'Asia/Kolkata' };

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [salaries, setSalaries] = useState([]);
  const [incentives, setIncentives] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loaded, setLoaded] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    const base = doc(db, 'users', user.uid);
    const mark = (k) => setLoaded((l) => (l[k] ? l : { ...l, [k]: true }));
    const fail = () => setError('We could not load your data. Check your connection and refresh.');
    const subs = [
      onSnapshot(query(collection(base, 'expenses'), orderBy('timestamp', 'desc')), (s) => {
        setExpenses(s.docs.map((d) => { const x = d.data(EST); return { id: d.id, ...x, timestamp: x.timestamp?.toDate?.() ?? new Date() }; }));
        mark('e');
      }, fail),
      onSnapshot(collection(base, 'salaryHistory'), (s) => { setSalaries(s.docs.map((d) => ({ id: d.id, ...d.data(EST) }))); mark('s'); }, fail),
      onSnapshot(collection(base, 'incentives'), (s) => {
        setIncentives(s.docs.map((d) => { const x = d.data(EST); return { id: d.id, ...x, timestamp: x.timestamp?.toDate?.() ?? new Date() }; }));
        mark('i');
      }, fail),
      onSnapshot(doc(base, 'settings', 'preferences'), (s) => { setSettings({ ...DEFAULT_PREFS, ...(s.exists() ? s.data() : {}) }); mark('p'); }, fail),
    ];
    return () => subs.forEach((u) => u());
  }, [user.uid]);

  const savePrefs = useCallback((patch) => setDoc(doc(db, 'users', user.uid, 'settings', 'preferences'), patch, { merge: true }), [user.uid]);
  const incomeFor = useCallback((m) => monthIncome(m, salaries, incentives), [salaries, incentives]);

  const ready = loaded.e && loaded.s && loaded.i && loaded.p;
  const value = useMemo(
    () => ({ expenses, salaries, incentives, settings: settings || DEFAULT_PREFS, ready, error, savePrefs, incomeFor }),
    [expenses, salaries, incentives, settings, ready, error, savePrefs, incomeFor]
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
export const useData = () => useContext(DataContext);
