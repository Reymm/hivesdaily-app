import { createFileRoute } from '@tanstack/react-router';
import { MedsPage } from '@/components/aerd/pages';
export const Route=createFileRoute('/meds')({head:()=>({meta:[{title:'BroncDaily — Your treatment routine'},{name:'description',content:'Track your pills, airway clearance routine, nebuliser cycles and your emergency card.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:MedsPage});
