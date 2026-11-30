import { useReadingLanguage } from './reading-language';
import { StorePills } from './extras';
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { PrivacyPolicy } from '@/components/aerd/extras';
import { ShareButton, ShareIconButton } from './share-button';
import { SUPPORT_EMAIL } from '@/lib/aerd-data';
import { WORDMARK_URL, LOGO_ALT } from './app-shell';

export const PUBLIC_PATHS = ['/privacy', '/support'];

export function PublicShell({ children }: { children: ReactNode }) {const {text:readText,locale,template,number}=useReadingLanguage();
  return <div className="app-shell"><header className="app-header"><a href="/" className="brand"><img src={WORDMARK_URL} alt={readText(LOGO_ALT)} className="brand-logo" width={1800} height={662}/></a><ShareIconButton/></header>{readText(children)}<footer className="flex flex-wrap justify-center gap-4 text-xs text-muted-foreground mt-7 pb-8"><Link to="/support">{readText("Support")}</Link><Link to="/privacy">{readText("Privacy policy")}</Link><a href="/">{readText("Open the app")}</a></footer></div>;
}

export function PrivacyPage() {const {text:readText,locale,template,number}=useReadingLanguage();
  return <main className="stack"><section className="surface"><h1 className="text-2xl mb-4">{readText("Privacy policy")}</h1><PrivacyPolicy/></section></main>;
}

function Block({ title, children }: { title: string; children: ReactNode }) {const {text:readText,locale,template,number}=useReadingLanguage();
  return <section className="surface"><h2 className="text-xl">{readText(title)}</h2><div className="text-muted-foreground mt-3 stack">{readText(children)}</div></section>;
}

export function SupportPage() {const {text:readText}=useReadingLanguage();
  return <main className="stack">
    <Block title={readText("Support")}><p>{readText("The fastest way to reach us is email: ")}<a className="text-primary font-bold" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>{readText(". BroncDaily is built by one person, so replies can take a day or two.")}</p></Block>
    <Block title={readText("Is BroncDaily free?")}><p>{readText("Yes. Free for everyone, and it will stay free. Supporter sign ups open soon, and nothing will ever be locked behind them.")}</p></Block>
    <Block title={readText("Where does my data live?")}><p>{readText("On your phone, and backed up automatically to your own private account storage so you do not lose it if something happens to your phone. Your data is private, and it is only ever shared if you choose to share it for research. Read our ")}<Link to="/privacy" className="text-primary font-bold underline">{readText("privacy policy")}</Link>{readText(".")}</p></Block>
    <Block title={readText("Is this medical advice?")}><p>{readText("No. BroncDaily is an education and tracking tool. It never tells you to start, stop, or change a medication. Talk to your own doctor about treatment decisions.")}</p></Block>
    <Block title={readText("How do I delete my data?")}><p>{readText("In the app, Settings has two options: Delete my account, and Delete everything on this phone. Either one works right away. You never need to email us to delete your data.")}</p></Block>
    <Block title={readText("Support BroncDaily")}><p>{readText("BroncDaily is free, and it will stay free. It was built with the bronchiectasis community, for people who manage airway clearance, nebulisers, and flare ups every day and had no daily app of their own.")}</p><p>{readText("Supporter sign ups open soon. Every feature in BroncDaily is free either way.")}</p><p>{readText("And if you share it with someone who needs it, that is support enough.")}</p><p>{readText("Thank you. Matt")}</p><ShareButton/><StorePills/></Block>
  </main>;
}
