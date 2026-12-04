'use client';
import {useEffect, useState} from 'react';
import {usePathname, useSearchParams} from 'next/navigation';

/** Thin top bar while the next page loads. Pages render fully on the server (no loading screen), so search
 *  engines get real 404 / redirect status codes; this bar is the feedback that a click was received. */
export function NavProgress() {
  const path = usePathname(), search = useSearchParams()?.toString();
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(false); }, [path, search]);
  useEffect(() => { if (!on) return; const t = setTimeout(() => setOn(false), 12000); return () => clearTimeout(t); }, [on]);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || a.target || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      setOn(true);
    };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);
  return on ? <div className="nav-progress" role="progressbar" aria-label="Loading page"/> : null;
}
