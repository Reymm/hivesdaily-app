import { useReadingLanguage } from './reading-language';
import { useNativeApp } from './extras';
import { GetTheApp as StorePills } from './get-the-app';
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { PrivacyPolicy } from '@/components/aerd/extras';
import { TermsBody } from './terms';
import { ShareButton, ShareIconButton } from './share-button';
import { SUPPORT_EMAIL } from '@/lib/aerd-data';
import { WORDMARK_URL, LOGO_ALT } from './app-shell';
import { HUB_APP_URL } from '@/lib/site-seo';

export const PUBLIC_PATHS = ['/privacy', '/terms', '/support'];

export function PublicShell({ children }: { children: ReactNode }) {const {text:readText,locale,template,number}=useReadingLanguage();
  return <div className="app-shell"><header className="app-header"><a href="/" className="brand"><img src={WORDMARK_URL} alt={readText(LOGO_ALT)} className="brand-logo" width={2704} height={928}/></a><ShareIconButton/></header>{readText(children)}<footer className="flex flex-wrap justify-center gap-4 text-xs text-muted-foreground mt-7 pb-8"><Link to="/support">{readText("Support")}</Link><Link to="/privacy">{readText("Privacy policy")}</Link><Link to="/terms">{readText("Terms of Use")}</Link><a href="/">{readText("Open the app")}</a></footer></div>;
}

/** QA 2: the app's own Terms of use (the links used to open Apple's EULA); it links Apple's terms for App Store installs. */
export function TermsPage() {const {locale}=useReadingLanguage();const fr=locale==='fr-CA';
  return <TermsBody lang={fr?'fr':'en'} app={{app:'HivesDaily',condition:fr?"l'urticaire chronique":'chronic hives',maker:'Helping Groups',email:SUPPORT_EMAIL}}/>;
}

export function PrivacyPage() {const {text:readText,locale,template,number}=useReadingLanguage();
  return <main className="stack"><section className="surface"><h1 className="text-2xl mb-4">{readText("Privacy policy")}</h1><PrivacyPolicy/></section></main>;
}

function Block({ title, children }: { title: string; children: ReactNode }) {const {text:readText,locale,template,number}=useReadingLanguage();
  return <section className="surface"><h2 className="text-xl">{readText(title)}</h2><div className="text-muted-foreground mt-3 stack">{readText(children)}</div></section>;
}

export function SupportPage() {const {text:readText}=useReadingLanguage();const native=useNativeApp();
  return <main className="stack">
    <Block title={readText("Support")}><p>{readText("The fastest way to reach us is email: ")}<a className="text-primary font-bold" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>{readText(". Replies can take a day or two.")}</p></Block>
    <Block title={readText("Is HivesDaily free?")}><p>{readText("Yes. Free for everyone, and it will stay free. Support is optional, and nothing will ever be locked behind it.")}</p></Block>
    <Block title={readText("Where does my data live?")}><p>{readText("On your phone. If you sign in, it is also backed up to your own private account, so you do not lose it if something happens to your phone. Your data is private, and it is only ever shared if you choose to share it for research. Read our ")}<Link to="/privacy" className="text-primary font-bold underline">{readText("privacy policy")}</Link>{readText(".")}</p></Block>
    <Block title={readText("Is this medical advice?")}><p>{readText("No. HivesDaily is an education and tracking tool. It never tells you to start, stop, or change a medication. Talk to your own doctor about treatment decisions.")}</p></Block>
    <Block title={readText("How do I delete my data?")}><p>{readText("In the app, Settings has two options: Delete my account, and Delete everything on this phone. Either one works right away. You never need to email us to delete your data.")}</p></Block>
    <Block title={readText("Support HivesDaily")}><p>{readText("HivesDaily is free, and it will stay free. It was built with the chronic hives community, for people who live with itch, hives and swelling every day and had no daily app of their own.")}</p><p>{readText(native?"Supporter sign ups open soon. Every feature in HivesDaily is free either way.":"If HivesDaily helps you, you can support it for $1.99, $4.99 or $9.99 a month, or with one time support. Every feature in HivesDaily is free either way.")}</p>{!native&&<p><Link to="/supporter" className="text-primary font-bold underline">{readText("Become a supporter")}</Link></p>}<p>{readText("And if you share it with someone who needs it, that is support enough.")}</p><p>{readText("Thank you.")}</p><ShareButton/><StorePills/></Block>
    <p className="text-xs text-center"><a className="underline" href={HUB_APP_URL}>{readText("Part of a family of apps")}</a></p>
  </main>;
}
