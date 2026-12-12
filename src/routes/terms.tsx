import { createFileRoute } from '@tanstack/react-router';
import { TermsPage } from '@/components/aerd/public-pages';
import { pageHead } from '@/lib/site-seo';
const t='HivesDaily — Terms of use', d='The terms for using HivesDaily: a free personal tracking app, not medical advice, with an optional supporter subscription.';
export const Route=createFileRoute('/terms')({head:()=>pageHead("/terms","HivesDaily — Terms of use","The terms for using HivesDaily: a free personal tracking app, not medical advice, with an optional supporter subscription."),component:TermsPage});
