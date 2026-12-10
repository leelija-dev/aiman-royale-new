import {get} from '@/lib/server';
import type {Site} from '@/lib/types';

// Browsers and crawlers ask for /favicon.ico directly: send them the favicon uploaded in admin, or the built-in one.
export const revalidate = 300;
export async function GET() {
  const fav = await get<Site>('site/').then(s => s.favicon || '').catch(() => '');
  return new Response(null, {status: 302, headers: {Location: fav || '/icons/favicon.ico', 'Cache-Control': 'public, max-age=300'}});
}
