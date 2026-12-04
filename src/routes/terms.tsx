import { createFileRoute } from '@tanstack/react-router';
import { TermsPage } from '@/components/aerd/public-pages';
const t='HivesDaily — Terms of use', d='The terms for using HivesDaily: a free personal tracking app, not medical advice, with an optional supporter subscription.';
export const Route=createFileRoute('/terms')({head:()=>({meta:[{title:t},{name:'description',content:d},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:TermsPage});
