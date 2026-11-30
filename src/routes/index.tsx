import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '@/components/aerd/pages';
export const Route = createFileRoute('/')({head:()=>({meta:[{title:'HivesDaily — Your Daily Chronic Hives Companion'},{name:'description',content:'Private daily hives and itch check ins, your weekly hive score, and treatment reminders for people living with chronic hives.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:HomePage});
