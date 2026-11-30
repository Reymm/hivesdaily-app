import { createFileRoute } from '@tanstack/react-router';
import { SupportPage } from '@/components/aerd/public-pages';
const t='BroncDaily — Support', d='Get help with BroncDaily: contact email, data and deletion answers, and how to help BroncDaily grow.';
export const Route=createFileRoute('/support')({head:()=>({meta:[{title:t},{name:'description',content:d},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:SupportPage});
