import { useEffect } from 'react';
import { istParts } from '../lib/dates';
import { REMINDERS } from '../lib/reminders';

// Runs only while D₹-Leo is open (tab or installed app). Reliable push while the app is closed
// needs a server-side scheduler (Firebase Cloud Functions + Cloud Scheduler); see the README.
export function useReminders(settings, toast) {
  const times = (settings.reminderTimes || []).join(',');
  const on = settings.notificationsEnabled;

  useEffect(() => {
    if (!on || !times) return undefined;
    const enabled = times.split(',');
    const tick = () => {
      const t = istParts();
      if (!enabled.includes(t.hhmm)) return;
      const key = `dr-leo-fired-${t.date}-${t.hhmm}`;
      try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* still show it */ }
      const r = REMINDERS.find((x) => x.time === t.hhmm);
      if (!r) return;
      toast(r.msg, '', 9000);
      if ('Notification' in window && Notification.permission === 'granted') {
        const opts = { body: r.msg, icon: '/icon-192.png', tag: key };
        if (navigator.serviceWorker?.ready) navigator.serviceWorker.ready.then((reg) => reg.showNotification('D₹-Leo', opts)).catch(() => new Notification('D₹-Leo', opts));
        else new Notification('D₹-Leo', opts);
      }
    };
    tick();
    const id = setInterval(tick, 20000);
    return () => clearInterval(id);
  }, [on, times, toast]);
}
