import { createFileRoute } from '@tanstack/react-router';
import { EatPage } from '@/components/aerd/pages';
export const Route=createFileRoute('/eat')({head:()=>({meta:[{title:'BroncDaily — Eat and drink'},{name:'description',content:'Fluids, eating enough, breathless day meals and reflux care for people living with bronchiectasis.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:EatPage});
