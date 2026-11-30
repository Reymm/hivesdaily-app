import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '@/components/aerd/pages';
export const Route = createFileRoute('/')({head:()=>({meta:[{title:'BroncDaily — Your Daily Bronchiectasis Companion'},{name:'description',content:'Private daily check ins, a flare up watch, clearance and treatment reminders for people living with bronchiectasis.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:HomePage});
