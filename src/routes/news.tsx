import { createFileRoute } from '@tanstack/react-router';
import { NewsPage } from '@/components/aerd/news';
const t='BroncDaily — News and stories';const d='Real stories and news for people living with bronchiectasis, picked by hand.';
export const Route=createFileRoute('/news')({head:()=>({meta:[{title:t},{name:'description',content:d},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:NewsPage});
