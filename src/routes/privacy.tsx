import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPage } from '@/components/aerd/public-pages';
const t='HivesDaily — Privacy policy', d='How HivesDaily handles your information: kept on your phone, backed up privately, and shared for research only if you choose.';
export const Route=createFileRoute('/privacy')({head:()=>({meta:[{title:t},{name:'description',content:d},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:PrivacyPage});
