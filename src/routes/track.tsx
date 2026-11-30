import { createFileRoute } from '@tanstack/react-router';
import { TrackPage } from '@/components/aerd/pages';
export const Route=createFileRoute('/track')({head:()=>({meta:[{title:'BroncDaily — Your symptoms and patterns'},{name:'description',content:'Record check ins and flare ups, see your own symptom trends, and export your doctor summary.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:TrackPage});
