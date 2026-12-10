import type {MetadataRoute} from 'next';
import {get} from '@/lib/server';
import type {Site} from '@/lib/types';

// Home-screen icon and name when the shop is added to a phone's home screen.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const site = await get<Site>('site/').catch(() => null);
  const fav = site?.favicon;
  return {
    name: site?.name || 'Aiman Royale', short_name: site?.name || 'Aiman Royale', start_url: '/', display: 'browser',
    background_color: '#ffffff', theme_color: '#ffffff',
    icons: fav ? [{src: fav, sizes: 'any', purpose: 'any'}]
      : [{src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png'}, {src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png'}],
  };
}
