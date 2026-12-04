import Link from 'next/link';
import {Search, ArrowRight} from 'lucide-react';
import {get} from '@/lib/server';
import type {ProductPage, Site} from '@/lib/types';
import {Card} from '@/components/collection-page';

export const metadata = {title: 'Page not found', robots: {index: false}};

/** Custom 404: shown for unknown pages, products and categories (with a real 404 status). */
export default async function NotFound() {
  const [site, picks] = await Promise.all([
    get<Site>('site/').catch(() => null),
    get<ProductPage>('products/?featured=1').then(r => r.results.length ? r : get<ProductPage>('products/?sort=newest')).catch(() => null),
  ]);
  const cats = (site?.collections || []).slice(0, 8);
  const products = (picks?.results || []).slice(0, 4);
  return <div className="nf">
    <section className="nf-hero">
      <p className="nf-code" aria-hidden="true">4<span>0</span>4</p>
      <p className="eyebrow">Page not found</p>
      <h1>This page has slipped away.</h1>
      <p className="nf-text">The page you’re looking for may have moved, sold out or never existed. Let’s find you something beautiful instead.</p>
      <form className="nf-search" action="/products" role="search">
        <label htmlFor="nf-q" className="sr-only">Search the store</label>
        <input id="nf-q" name="q" type="search" placeholder="Search for suits, anarkali, gowns…" autoComplete="off"/>
        <button type="submit" aria-label="Search"><Search size={18}/></button>
      </form>
      <div className="nf-actions">
        <Link className="button" href="/products">Shop All Styles</Link>
        <Link className="button outline" href="/">Back to Home</Link>
      </div>
      {cats.length > 0 && <nav className="nf-cats" aria-label="Popular categories">
        {cats.map(c => <Link key={c.slug} href={`/collections/${c.slug}`}>{c.label || c.name}</Link>)}
      </nav>}
    </section>
    {products.length > 0 && <section className="nf-picks" aria-labelledby="nf-picks-h">
      <div className="nf-picks-head"><h2 id="nf-picks-h">You may love</h2><Link href="/products">View all <ArrowRight size={16}/></Link></div>
      <div className="cp-grid nf-grid">{products.map(p => <Card key={p.id} p={p}/>)}</div>
    </section>}
  </div>;
}
