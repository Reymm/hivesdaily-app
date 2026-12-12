import { createFileRoute } from '@tanstack/react-router';
import { SupporterScreen } from '@/components/aerd/extras';
import { pageHead } from '@/lib/site-seo';
export const Route=createFileRoute('/supporter')({head:()=>pageHead("/supporter","HivesDaily — Supporter","Optional monthly or one time support for HivesDaily. Every feature stays free either way."),component:SupporterScreen});
