import { createFileRoute } from '@tanstack/react-router';
import { LearnPage } from '@/components/aerd/pages';
import { ABOUT_TOPIC } from '@/lib/aerd-about';
// ?topic=about is the deep link into About (see src/lib/aerd-about.ts); anything else opens Start here.
export const Route=createFileRoute('/learn')({validateSearch:(s:Record<string,unknown>):{topic?:typeof ABOUT_TOPIC}=>s['topic']===ABOUT_TOPIC?{topic:ABOUT_TOPIC}:{},head:()=>({meta:[{title:'HivesDaily — Understanding chronic hives'},{name:'description',content:'Plain language chronic hives education with a source on every topic, myths and facts, treatment overviews and community resources.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:LearnPage});
