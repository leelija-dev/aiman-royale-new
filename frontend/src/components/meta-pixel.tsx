'use client';
import {usePathname} from 'next/navigation';
import {useEffect, useRef} from 'react';
import {flushPixel, track} from '@/lib/meta';

let injected = false;
/** Loads the Meta pixel once, fires PageView on every route change, and renders the
 *  <noscript> fallback pixel. pixelId comes from /api/site/ (public, not a secret). */
export function MetaPixel({pixelId}: {pixelId?: string | null}) {
  const pathname = usePathname();
  const last = useRef('');

  useEffect(() => {
    if (!pixelId || injected || typeof window === 'undefined') return;
    injected = true;
    if (!window.fbq) {
      // Standard Meta pixel bootstrap: defines window.fbq as a queue until fbevents.js loads.
      const code = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${String(pixelId).replace(/\D/g, '')}');`;
      const el = document.createElement('script');
      el.textContent = code;
      document.head.appendChild(el);
    }
    flushPixel();
  }, [pixelId]);

  useEffect(() => {
    if (!pixelId || !pathname || last.current === pathname) return;
    last.current = pathname;
    track('PageView', {}, {server: true});
  }, [pathname, pixelId]);

  if (!pixelId) return null;
  return <noscript><img height="1" width="1" style={{display: 'none'}} alt="" src={`https://www.facebook.com/tr?id=${String(pixelId).replace(/\D/g, '')}&ev=PageView&noscript=1`}/></noscript>;
}
