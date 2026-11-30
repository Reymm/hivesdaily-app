import { createFileRoute } from '@tanstack/react-router';
import { EatPage } from '@/components/aerd/pages';
export const Route=createFileRoute('/eat')({head:()=>({meta:[{title:'HivesDaily — Eat and drink'},{name:'description',content:'Alcohol, painkillers, the low histamine diet and a simple food and symptom note, for people living with chronic hives.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:EatPage});
