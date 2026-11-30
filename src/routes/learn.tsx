import { createFileRoute } from '@tanstack/react-router';
import { LearnPage } from '@/components/aerd/pages';
export const Route=createFileRoute('/learn')({head:()=>({meta:[{title:'BroncDaily — Understanding bronchiectasis'},{name:'description',content:'Plain bronchiectasis education, myths and facts, treatment overviews and community resources.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:LearnPage});
