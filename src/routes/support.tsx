import { createFileRoute } from '@tanstack/react-router';
import { SupportPage } from '@/components/aerd/public-pages';
const t='HivesDaily — Support', d='Get help with HivesDaily: contact email, data and deletion answers, and how to help HivesDaily grow.';
export const Route=createFileRoute('/support')({head:()=>({meta:[{title:t},{name:'description',content:d},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:SupportPage});
