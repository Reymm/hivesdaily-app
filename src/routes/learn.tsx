import { createFileRoute } from '@tanstack/react-router';
import { LearnPage } from '@/components/aerd/pages';
export const Route=createFileRoute('/learn')({head:()=>({meta:[{title:'HivesDaily — Understanding chronic hives'},{name:'description',content:'Plain language chronic hives education with a source on every topic, myths and facts, treatment overviews and community resources.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:LearnPage});
