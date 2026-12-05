"""Meta (Facebook) Pixel + Conversions API.

The storefront fires fbq() events in the browser; this module sends the same
events server-side so they survive ad-blockers, ITP and closed tabs. Both sides
share an event_id so Meta deduplicates them into a single event.

Customer parameters (email, phone, name) are SHA-256 hashed before sending, per
the Conversions API spec. Delivery is fire-and-forget in a daemon thread:
analytics must never slow down or break checkout.
"""
import hashlib
import logging
import re
import threading
import time
import uuid

import requests
from django.conf import settings
from django.db import transaction
from django.utils import timezone

log = logging.getLogger(__name__)


def configured():
    return bool(settings.META_PIXEL_ID and settings.META_CAPI_TOKEN)


def _sha(value):
    v = str(value or '').strip().lower()
    return hashlib.sha256(v.encode()).hexdigest() if v else None


def _first(*vals):
    for v in vals:
        if v: return str(v).strip()
    return ''


def user_data(request=None, user=None, hints=None):
    """Meta user_data: hashed PII plus request context (IP, UA, _fbc/_fbp cookies).
    hints may carry checkout-address values for guests or guest checkouts."""
    hints = hints or {}
    if user is None and request is not None:
        u = getattr(request, 'user', None)
        if u is not None and u.is_authenticated: user = u
    email = _first(hints.get('email'), getattr(user, 'email', '')).lower()
    phone = re.sub(r'\D', '', _first(hints.get('phone'), getattr(user, 'phone', '')))
    if phone.startswith('00'): phone = phone[2:]
    name = _first(hints.get('name'), (user.get_full_name() if user else ''))
    parts = name.split(' ', 1)
    fn = _first(hints.get('first_name'), parts[0] if parts and parts[0] else '', getattr(user, 'first_name', ''))
    ln = _first(hints.get('last_name'), parts[1] if len(parts) > 1 else '', getattr(user, 'last_name', ''))
    ext = ''
    if user is not None: ext = str(user.pk)
    elif request is not None:
        try: ext = request.session.session_key or ''
        except Exception: ext = ''
    ud = {}
    if email: ud['em'] = _sha(email)
    if phone: ud['ph'] = _sha(phone)
    if fn: ud['fn'] = _sha(fn)
    if ln: ud['ln'] = _sha(ln)
    if ext: ud['external_id'] = _sha('ar_' + ext)
    if request is not None:
        xff = request.META.get('HTTP_X_FORWARDED_FOR', '')
        ip = (xff.split(',')[0].strip() if xff else '') or request.META.get('REMOTE_ADDR', '')
        if ip: ud['client_ip_address'] = ip
        ua = request.META.get('HTTP_USER_AGENT', '')
        if ua: ud['client_user_agent'] = ua[:500]
        for cookie, key in (('_fbc', 'fbc'), ('_fbp', 'fbp')):
            v = request.COOKIES.get(cookie, '')
            if v: ud[key] = v[:500]
    return ud


def send_event(request, event_name, event_id=None, custom_data=None, user=None, hints=None, event_source_url=None):
    """Queue one Conversions API event. Never raises, never blocks the response."""
    if not configured(): return
    try:
        event = {'event_name': event_name, 'event_time': int(time.time()), 'action_source': 'website',
                 'user_data': user_data(request, user=user, hints=hints)}
        if event_id: event['event_id'] = str(event_id)[:100]
        if event_source_url and str(event_source_url).startswith('http'): event['event_source_url'] = str(event_source_url)[:500]
        if custom_data: event['custom_data'] = custom_data
        body = {'data': [event]}
        if settings.META_CAPI_TEST_CODE: body['test_event_code'] = settings.META_CAPI_TEST_CODE
        url = f"https://graph.facebook.com/{settings.META_GRAPH_VERSION}/{settings.META_PIXEL_ID}/events"
        def post():
            try:
                r = requests.post(url, json=body, params={'access_token': settings.META_CAPI_TOKEN}, timeout=10)
                if r.status_code >= 400: log.warning('Meta CAPI %s rejected: HTTP %s', event_name, r.status_code)
            except Exception:
                pass
        threading.Thread(target=post, daemon=True).start()
    except Exception:
        pass


def product_custom(p, quantity=1):
    """custom_data for a single Product (ViewContent, wishlist, search result…)."""
    qty = max(1, int(quantity or 1))
    price = float(p.price or 0)
    return {'content_ids': [str(p.id)], 'content_name': p.name, 'content_type': 'product',
            'contents': [{'id': str(p.id), 'quantity': qty, 'item_price': price}],
            'value': price * qty, 'currency': 'INR', 'num_items': qty}


def variant_custom(v, quantity=1):
    """custom_data for a cart add: the product plus the chosen size/colour."""
    d = product_custom(v.product, quantity)
    d['contents'][0]['item_name'] = f"{v.product.name} · Size {v.size} · {v.colour}"
    if v.sku: d['contents'][0]['id'] = v.sku
    return d


def order_custom(order):
    """custom_data for a whole Order (checkout, purchase). content_id = product id,
    matching what the browser sends for ViewContent / AddToCart."""
    items = list(order.items.select_related('variant'))
    contents = [{'id': str(i.variant.product_id), 'quantity': int(i.quantity), 'item_price': float(i.unit_price)}
                for i in items if i.variant_id and i.variant.product_id]
    return {'content_type': 'product', 'content_ids': [c['id'] for c in contents], 'contents': contents,
            'value': float(order.total), 'currency': 'INR', 'num_items': sum(c['quantity'] for c in contents)}


def address_hints(order):
    a = order.address or {}
    name = str(a.get('name', '')).split(' ', 1)
    return {'email': a.get('email', ''), 'phone': a.get('phone', ''),
            'first_name': name[0] if name else '', 'last_name': name[1] if len(name) > 1 else ''}


def purchase(order, request=None, event_id=None):
    """Server-side Purchase. event_id is deterministic so the browser pixel's
    Purchase (same id) and any duplicate server call deduplicate."""
    if not configured(): return
    eid = event_id or 'purchase_' + str(order.id)
    url = settings.PUBLIC_SITE_URL + '/payment/return?order=' + str(order.id)
    def go():
        send_event(request, 'Purchase', event_id=eid, custom_data=order_custom(order),
                   user=order.user, hints=address_hints(order), event_source_url=url)
    transaction.on_commit(go)


def new_event_id():
    return uuid.uuid4().hex
