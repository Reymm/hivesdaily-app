// Edit only this list to add, change or remove News and stories items.
// Summaries in our own words. No claims beyond the source. Every item needs a working link.
export type NewsTag='Story'|'Research'|'Treatment news';
export type NewsItem={title:string;tag:NewsTag;date?:string;summary:string;sourceName:string;sourceUrl:string};
// date format: 'YYYY-MM' (shown as month and year). Leave it out for no date.
export const NEWS:NewsItem[]=[
{tag:'Treatment news',date:'2025-04',title:'Dupixent approved in the US for chronic hives',summary:'On April 18, 2025, the FDA approved Dupixent (dupilumab), an injection every 2 weeks, for people 12 and older whose chronic spontaneous urticaria stays active despite antihistamines. Approval in other countries differs.',sourceName:'Regeneron news release',sourceUrl:'https://investor.regeneron.com/news-releases/news-release-details/dupixentr-dupilumab-approved-us-first-new-targeted-therapy-over'},
{tag:'Treatment news',date:'2025-09',title:'Rhapsido approved in the US for chronic hives',summary:'On September 30, 2025, the FDA approved Rhapsido (remibrutinib), a tablet taken twice a day, for adults whose chronic spontaneous urticaria stays active despite antihistamines. It works inside mast cells to calm the release of histamine.',sourceName:'Novartis media release',sourceUrl:'https://www.novartis.com/us-en/news/media-releases/novartis-receives-fda-approval-rhapsido-remibrutinib-only-oral-targeted-btki-treatment-chronic-spontaneous-urticaria-csu'},
{tag:'Treatment news',date:'2026-07',title:'Rhapsido approved in Canada',summary:'In July 2026, Health Canada approved Rhapsido (remibrutinib) for adults whose chronic spontaneous urticaria stays active despite antihistamines. Approval is not the same as coverage, so ask your specialist whether it is available to you.',sourceName:'Novartis Canada media release',sourceUrl:'https://www.novartis.com/ca-en/news/media-releases/novartis-receives-health-canada-approval-rrhapsido-remibrutinib-tablets-oral-treatment-adults-csu'},
];
export function sortedNews(list=NEWS){return [...list].sort((a,b)=>(b.date??'').localeCompare(a.date??''));}
export function newsDate(d?:string,locale='en-CA'){if(!d)return null;const [y,m]=d.split('-').map(Number);return new Date(y??2000,(m??1)-1,1).toLocaleDateString(locale,{month:'long',year:'numeric'});}
