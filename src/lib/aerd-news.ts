// Edit only this list to add, change or remove News and stories items.
// Summaries in our own words. No claims beyond the source. Every item needs a working link.
export type NewsTag='Story'|'Research'|'Treatment news';
export type NewsItem={title:string;tag:NewsTag;date?:string;summary:string;sourceName:string;sourceUrl:string};
// date format: 'YYYY-MM' (shown as month and year). Leave it out for no date.
export const NEWS:NewsItem[]=[
{tag:'Treatment news',date:'2025-08',title:'Brinsupri approved in the US',summary:'On August 12, 2025, the FDA approved Brinsupri (brensocatib), a once a day pill, for people 12 and older with bronchiectasis not caused by cystic fibrosis. It is the first medicine approved to treat bronchiectasis itself. Approval in other countries differs.',sourceName:'Insmed, as reproduced on Drugs.com',sourceUrl:'https://www.drugs.com/newdrugs/fda-approves-brinsupri-brensocatib-non-cystic-fibrosis-bronchiectasis-6592.html'},
{tag:'Story',date:'2026-07',title:'World Bronchiectasis Day, July 1',summary:'Every July 1, the Bronchiectasis and NTM Association and partner groups around the world mark World Bronchiectasis Day to raise awareness of the condition and the people living with it.',sourceName:'World Bronchiectasis Day',sourceUrl:'https://worldbronchiectasisday.org'},
];
export function sortedNews(list=NEWS){return [...list].sort((a,b)=>(b.date??'').localeCompare(a.date??''));}
export function newsDate(d?:string,locale='en-CA'){if(!d)return null;const [y,m]=d.split('-').map(Number);return new Date(y??2000,(m??1)-1,1).toLocaleDateString(locale,{month:'long',year:'numeric'});}
