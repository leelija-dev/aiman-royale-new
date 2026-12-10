import {AuthForm} from '@/components/auth';import {get, signedIn, safeNext} from '@/lib/server';import {redirect} from 'next/navigation';import {Site} from '@/lib/types';
export const metadata={title:'Create an Account',robots:{index:false,follow:false}};
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
// Already signed in? Skip the form and go to My Account (or the page they came from).
export default async function Page({searchParams}:Props){const q=await searchParams;if(await signedIn())redirect(safeNext(q.next||q.redirect));const site=await get<Site>('site/');return <AuthForm register whatsappReady={site.whatsapp_ready} googleReady={!!site.google_ready}/>}
