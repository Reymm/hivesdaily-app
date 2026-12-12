import { createFileRoute } from '@tanstack/react-router';
import { SupportPage } from '@/components/aerd/public-pages';
import { pageHead } from '@/lib/site-seo';
const t='HivesDaily — Support', d='Get help with HivesDaily: contact email, data and deletion answers, and how to help HivesDaily grow.';
export const Route=createFileRoute('/support')({head:()=>pageHead("/support","HivesDaily — Support","Get help with HivesDaily: contact email, data and deletion answers, and how to help HivesDaily grow."),component:SupportPage});
