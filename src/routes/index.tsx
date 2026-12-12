import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '@/components/aerd/pages';
import { pageHead, appJsonLd } from '@/lib/site-seo';
export const Route = createFileRoute('/')({head:()=>pageHead("/","HivesDaily — Chronic Hives Companion","Free daily check-ins for people living with chronic hives. Private by default.",[appJsonLd()]),component:HomePage});
