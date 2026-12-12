import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '@/components/aerd/pages';
import { pageHead, appJsonLd } from '@/lib/site-seo';
export const Route = createFileRoute('/')({head:()=>pageHead("/","HivesDaily — Your Daily Chronic Hives Companion","Private daily hives and itch check ins, your weekly hive score, and treatment reminders for people living with chronic hives.",[appJsonLd()]),component:HomePage});
