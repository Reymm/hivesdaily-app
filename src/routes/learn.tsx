import { createFileRoute } from '@tanstack/react-router';
import { LearnPage } from '@/components/aerd/pages';
import { ABOUT_TOPIC } from '@/lib/aerd-about';
import { pageHead, appJsonLd } from '@/lib/site-seo';
// About is a tab inside Learn; its own address for search is the one shared deep link.
const ABOUT_PATH = `/learn?${new URLSearchParams({ topic: ABOUT_TOPIC })}`;
// ?topic=about is the deep link into About (see src/lib/aerd-about.ts); anything else opens Start here.
export const Route=createFileRoute('/learn')({validateSearch:(s:Record<string,unknown>):{topic?:typeof ABOUT_TOPIC}=>s['topic']===ABOUT_TOPIC?{topic:ABOUT_TOPIC}:{},head:(ctx)=>ctx.match.search.topic===ABOUT_TOPIC?pageHead(ABOUT_PATH,"HivesDaily — About","Why HivesDaily exists. Built with the ones who live with hives, and part of a family of free apps from Helping Groups.",[appJsonLd()]):pageHead('/learn',"HivesDaily — Understanding chronic hives","Plain language chronic hives education with a source on every topic, myths and facts, treatment overviews and community resources."),component:LearnPage});
