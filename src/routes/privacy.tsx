import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPage } from '@/components/aerd/public-pages';
import { pageHead } from '@/lib/site-seo';
const t='HivesDaily — Privacy policy', d='How HivesDaily handles your information: kept on your phone, backed up privately, and shared for research only if you choose.';
export const Route=createFileRoute('/privacy')({head:()=>pageHead("/privacy","HivesDaily — Privacy policy","How HivesDaily handles your information: kept on your phone, backed up privately, and shared for research only if you choose."),component:PrivacyPage});
