import { createFileRoute } from '@tanstack/react-router';
import { SupporterScreen } from '@/components/aerd/extras';
export const Route=createFileRoute('/supporter')({head:()=>({meta:[{title:'HivesDaily — Supporter'},{name:'description',content:'Support HivesDaily for $1.99, $4.99 or $9.99 a month, or with one time support. Every feature stays free either way.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:SupporterScreen});
