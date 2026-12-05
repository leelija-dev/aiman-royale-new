'use client';
import {api} from '@/lib/client';
import type {Order} from '@/lib/types';

type Params = Record<string, unknown>;
declare global { interface Window { fbq?: (...a: unknown[]) => void; _fbq?: unknown } }

const pending: unknown[][] = [];
function push(args: unknown[]) { if (typeof window === 'undefined') return; if (window.fbq) window.fbq(...args); else pending.push(args); }
/** Replay events queued before the pixel snippet loaded. Called by <MetaPixel/>. */
export function flushPixel() { if (!window.fbq) return; while (pending.length) window.fbq(...(pending.shift() as unknown[])); }
export const newEventId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

/**
 * Fire a Meta event in the browser (fbq) and, unless server:false, mirror it to the
 * Conversions API via /api/events/ with the same event_id — Meta counts the pair once.
 * data uses the standard custom_data keys (value, currency, content_ids, contents…).
 */
export function track(event: string, data: Params = {}, opts: {eventId?: string; custom?: boolean; server?: boolean; user?: Params} = {}) {
  const id = opts.eventId || newEventId();
  push([opts.custom ? 'trackCustom' : 'track', event, data, {eventID: id}]);
  if (opts.server === false) return id;
  const body: Params = {event, event_id: id, event_source_url: window.location.href};
  for (const k of ['value','currency','content_ids','content_name','content_category','content_type','contents','num_items','search_string','status','predicted_ltv'])
    if (data[k] !== undefined) body[k] = data[k];
  if (opts.user) body.user = opts.user;
  void api('events/', 'POST', body).catch(() => {});
  return id;
}

/** custom_data for one product (ViewContent, AddToCart, wishlist…). */
export function productData(p: {id: number; name: string; price: string | number}, qty = 1): Params {
  const price = Number(p.price) || 0;
  return {content_ids: [String(p.id)], content_name: p.name, content_type: 'product',
          value: price * qty, currency: 'INR',
          contents: [{id: String(p.id), quantity: qty, item_price: price}], num_items: qty};
}

/** custom_data for a bag / cart view or checkout start. */
export function bagData(items: {product: {id?: number; name?: string; price?: string | number}; quantity: number}[], subtotal?: string | number): Params {
  const contents = items.filter(i => i.product && i.product.id).map(i => ({id: String(i.product.id), quantity: i.quantity, item_price: Number(i.product.price) || 0}));
  const value = contents.reduce((n, c) => n + c.item_price * c.quantity, 0);
  return {content_ids: contents.map(c => c.id), content_type: 'product', contents,
          value: subtotal !== undefined ? Number(subtotal) : value, currency: 'INR',
          num_items: contents.reduce((n, c) => n + c.quantity, 0)};
}

/** custom_data for an order (AddPaymentInfo, Purchase). content_id = product id,
 *  matching ViewContent / AddToCart so Meta can tie the funnel together. */
export function orderData(order: Order): Params {
  const contents = (order.items || []).map(i => ({id: String(i.product ?? ''), quantity: i.quantity, item_price: Number(i.unit_price) || 0})).filter(c => c.id && c.id !== 'undefined');
  return {content_ids: contents.map(c => c.id), content_type: 'product', contents,
          value: Number(order.total) || 0, currency: 'INR',
          num_items: contents.reduce((n, c) => n + c.quantity, 0)};
}

const PAID = ['paid', 'cod', 'processing', 'shipped', 'delivered'];
export const orderPaid = (o: Order | null | undefined) => !!o && PAID.includes(o.status);
/** Browser-side Purchase. The server sends the authoritative CAPI Purchase itself
 *  (same deterministic event_id purchase_<order.id>) — only the pixel call is needed. */
export function trackPurchase(order: Order) {
  track('Purchase', orderData(order), {eventId: `purchase_${order.id}`, server: false});
}
