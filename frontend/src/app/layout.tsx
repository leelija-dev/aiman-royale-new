import type {Metadata} from 'next';
import {Header,Footer} from '@/components/chrome';
import {SizeGuide} from '@/components/size-guide';
import {Suspense} from 'react';
import {NavProgress} from '@/components/nav-progress';
import {MetaPixel} from '@/components/meta-pixel';
import {get,origin} from '@/lib/server';
import type {Site} from '@/lib/types';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/great-vibes/latin-400.css';
import '@fontsource/jost/latin-400.css';
import '@fontsource/jost/latin-500.css';
import '@fontsource/jost/latin-600.css';
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/playfair-display/latin-600.css';
import './globals.css';
export const dynamic='force-dynamic';
const baseMetadata:Metadata={metadataBase:new URL(origin),title:{default:'Aiman Royale | Designer Ethnic Wear for Women',template:'%s | Aiman Royale'},description:'Discover designer salwar suits, lehengas, palazzo sets and Indo-western styles. Book a personal fitting or styling appointment with Aiman Royale.',openGraph:{siteName:'Aiman Royale',locale:'en_IN',type:'website'},robots:{index:true,follow:true}};
/** Favicon: the one uploaded in Admin → Site settings, else the built-in AR icon in /public/icons. */
export async function generateMetadata():Promise<Metadata>{
 const fav=await get<Site>('site/').then(s=>s.favicon||'').catch(()=>'');
 const v=fav?`?v=${encodeURIComponent(fav.split('/').pop()||'')}`:'';
 const icons:Metadata['icons']=fav
  ?{icon:[{url:fav+v}],shortcut:[fav+v],apple:[{url:fav+v}]}
  :{icon:[{url:'/icons/favicon.ico',sizes:'48x48'},{url:'/icons/icon-32.png',sizes:'32x32',type:'image/png'},{url:'/icons/icon-192.png',sizes:'192x192',type:'image/png'}],shortcut:['/icons/favicon.ico'],apple:[{url:'/icons/apple-icon.png',sizes:'180x180'}]};
 return {...baseMetadata,icons,manifest:'/manifest.webmanifest'};
}
export default async function RootLayout({children}:{children:React.ReactNode}){let site:Site;try{site=await get<Site>('site/');}catch{site={name:'Aiman Royale',announcement:'Thoughtfully designed. Beautifully you.',hero_title:'Shop Luxury',hero_description:'',hero_image:'/images/hero.webp',phone:'',email:'',address:'',cod_enabled:false,payment_ready:false,whatsapp_ready:false,collections:[]};}return <html lang="en-IN"><body><Suspense fallback={null}><NavProgress/></Suspense><a className="skip-link" href="#main">Skip to content</a><Header site={site}/><MetaPixel pixelId={site.meta_pixel}/><main id="main">{children}</main><Footer site={site}/><SizeGuide/></body></html>;}
