import { Link } from '@tanstack/react-router';

/**
 * Terms of use for the fleet's apps (AERDaily QA 2: the Terms link went to Apple's EULA). One text per language,
 * filled with the app's own name, condition, maker and help address; one language per screen.
 */
import type React from 'react';
export type TermsLang = 'en' | 'fr' | 'fr-vous' | 'de' | 'es';
export type TermsApp = { app: string; condition: string; maker: string; email: string };
type S = [string, string];
export type TermsText = { title: string; appleTitle: string; updated: string; intro: string; sections: [S, S, S, S, S, S]; privacy: string; privacyLink: string; apple: string; appleLink: string; questions: string };

const EN = (a: TermsApp): TermsText => ({
  title: 'Terms of use', appleTitle: 'App Store purchases', updated: 'Last updated: December 4, 2026',
  intro: `These terms cover your use of ${a.app}, a free app for people living with ${a.condition}, built by ${a.maker}. By using ${a.app} you agree to them. If you do not agree, please do not use the app.`,
  sections: [
    ['Not medical advice', `${a.app} helps you keep your own notes and logs. It does not diagnose, treat or give medical advice, and any score it shows is for personal tracking only, not a clinical assessment. Always follow your doctor's advice, and in an emergency call your local emergency number.`],
    ['Free, with an optional supporter subscription', `${a.app} is free, and every feature works without paying. Supporter is an optional monthly subscription that helps keep the app running. It renews automatically each month until you cancel. If you subscribe in the App Store or Google Play, that store handles payment, renewal, cancellation and refunds under its own terms. If you subscribe on the web, you can cancel anytime by emailing ${a.email}.`],
    ['Your data', 'Your logs are yours. How they are stored, backed up and, only if you choose, shared for research is explained in the privacy policy.'],
    ['Using the app fairly', `Use ${a.app} for your own tracking, or for someone you care for with their permission. Do not try to break or overload the app, or to reach anyone else's data.`],
    ['No guarantees', `${a.app} is provided as it is. We work hard to keep it accurate and running, but we cannot promise it will always be available or free of mistakes. Keep your own copy of anything important: you can export your logs in Settings. To the extent the law allows, ${a.app} is not liable for any loss that comes from using it.`],
    ['Changes', 'If these terms change, the new version will be posted here with a new date.'],
  ],
  privacy: 'Privacy policy', privacyLink: 'Read the privacy policy',
  apple: `If you got ${a.app} from Apple's App Store, Apple's standard licence terms also apply.`, appleLink: "Apple's standard licence terms",
  questions: `Questions? Write to ${a.email}.`,
});
const FR = (a: TermsApp): TermsText => ({
  title: "Conditions d'utilisation", appleTitle: "Achats dans l'App Store", updated: 'Dernière mise à jour : 4 décembre 2026',
  intro: `Ces conditions encadrent ton utilisation de ${a.app}, une application gratuite pour les personnes qui vivent avec ${a.condition}, créée par ${a.maker}. En utilisant ${a.app}, tu les acceptes. Si tu ne les acceptes pas, n'utilise pas l'application.`,
  sections: [
    ['Pas un avis médical', `${a.app} t'aide à tenir tes propres notes et journaux. Elle ne pose pas de diagnostic, ne traite pas et ne donne pas d'avis médical, et tout score affiché sert seulement à ton suivi personnel, pas à une évaluation clinique. Suis toujours les conseils de ton médecin et, en cas d'urgence, appelle le numéro d'urgence local.`],
    ['Gratuite, avec un abonnement de soutien facultatif', `${a.app} est gratuite, et toutes les fonctions marchent sans payer. Le soutien est un abonnement mensuel facultatif qui aide à faire vivre l'application. Il se renouvelle automatiquement chaque mois jusqu'à ce que tu l'annules. Si tu t'abonnes dans l'App Store ou Google Play, ce magasin gère le paiement, le renouvellement, l'annulation et les remboursements selon ses propres conditions. Si tu t'abonnes sur le Web, tu peux annuler en tout temps en écrivant à ${a.email}.`],
    ['Tes données', "Tes journaux t'appartiennent. La politique de confidentialité explique comment ils sont conservés, sauvegardés et, seulement si tu le choisis, partagés pour la recherche."],
    ["Utiliser l'application correctement", `Utilise ${a.app} pour ton propre suivi, ou pour une personne dont tu prends soin avec sa permission. N'essaie pas de briser ou de surcharger l'application, ni d'accéder aux données de quelqu'un d'autre.`],
    ['Aucune garantie', `${a.app} est offerte telle quelle. Nous travaillons fort pour qu'elle reste exacte et fonctionnelle, mais nous ne pouvons pas promettre qu'elle sera toujours disponible ou sans erreur. Garde ta propre copie de tout ce qui est important : tu peux exporter tes journaux dans les réglages. Dans la mesure permise par la loi, ${a.app} n'est pas responsable des pertes qui découlent de son utilisation.`],
    ['Modifications', 'Si ces conditions changent, la nouvelle version sera publiée ici avec une nouvelle date.'],
  ],
  privacy: 'Politique de confidentialité', privacyLink: 'Lire la politique de confidentialité',
  apple: `Si tu as obtenu ${a.app} dans l'App Store d'Apple, les conditions de licence standard d'Apple s'appliquent aussi.`, appleLink: "Conditions de licence standard d'Apple",
  questions: `Des questions? Écris à ${a.email}.`,
});
const FR_VOUS = (a: TermsApp): TermsText => ({
  title: "Conditions d'utilisation", appleTitle: "Achats dans l'App Store", updated: 'Dernière mise à jour : 4 décembre 2026',
  intro: `Ces conditions encadrent votre utilisation de ${a.app}, une application gratuite pour les personnes qui vivent avec ${a.condition}, créée par ${a.maker}. En utilisant ${a.app}, vous les acceptez. Si vous ne les acceptez pas, n'utilisez pas l'application.`,
  sections: [
    ['Pas un avis médical', `${a.app} vous aide à tenir vos propres notes et suivis. Elle ne pose pas de diagnostic, ne traite pas et ne donne pas d'avis médical, et tout score affiché sert seulement à votre suivi personnel, pas à une évaluation clinique. Suivez toujours les conseils de votre médecin et, en cas d'urgence, appelez le numéro d'urgence local.`],
    ['Gratuite, avec un abonnement de soutien facultatif', `${a.app} est gratuite, et toutes les fonctions marchent sans payer. Le soutien est un abonnement mensuel facultatif qui aide à faire vivre l'application. Il se renouvelle automatiquement chaque mois jusqu'à ce que vous l'annuliez. Si vous vous abonnez dans l'App Store ou Google Play, ce magasin gère le paiement, le renouvellement, l'annulation et les remboursements selon ses propres conditions. Si vous vous abonnez sur le Web, vous pouvez annuler à tout moment en écrivant à ${a.email}.`],
    ['Vos données', 'Vos suivis vous appartiennent. La politique de confidentialité explique comment ils sont conservés, sauvegardés et, seulement si vous le choisissez, partagés pour la recherche.'],
    ["Utiliser l'application correctement", `Utilisez ${a.app} pour votre propre suivi, ou pour une personne dont vous prenez soin avec sa permission. N'essayez pas de casser ou de surcharger l'application, ni d'accéder aux données de quelqu'un d'autre.`],
    ['Aucune garantie', `${a.app} est fournie telle quelle. Nous travaillons dur pour qu'elle reste exacte et disponible, mais nous ne pouvons pas promettre qu'elle le sera toujours ni qu'elle sera sans erreur. Gardez votre propre copie de tout ce qui est important : vous pouvez exporter vos suivis dans les réglages. Dans la mesure permise par la loi, ${a.app} n'est pas responsable des pertes liées à son utilisation.`],
    ['Modifications', 'Si ces conditions changent, la nouvelle version sera publiée ici avec une nouvelle date.'],
  ],
  privacy: 'Politique de confidentialité', privacyLink: 'Lire la politique de confidentialité',
  apple: `Si vous avez obtenu ${a.app} dans l'App Store d'Apple, les conditions de licence standard d'Apple s'appliquent aussi.`, appleLink: "Conditions de licence standard d'Apple",
  questions: `Des questions ? Écrivez à ${a.email}.`,
});
const DE = (a: TermsApp): TermsText => ({
  title: 'Nutzungsbedingungen', appleTitle: 'Käufe im App Store', updated: 'Zuletzt aktualisiert: 4. Dezember 2026',
  intro: `Diese Bedingungen gelten für deine Nutzung von ${a.app}, einer kostenlosen App für Menschen mit ${a.condition}, entwickelt von ${a.maker}. Wenn du ${a.app} nutzt, stimmst du ihnen zu. Wenn du nicht zustimmst, nutze die App bitte nicht.`,
  sections: [
    ['Keine medizinische Beratung', `${a.app} hilft dir, deine eigenen Notizen und Einträge zu führen. Die App stellt keine Diagnosen, behandelt nicht und gibt keinen medizinischen Rat. Jeder angezeigte Wert dient nur deiner persönlichen Verlaufskontrolle und ist keine klinische Bewertung. Folge immer dem Rat deiner Ärztin oder deines Arztes und ruf im Notfall die örtliche Notrufnummer an.`],
    ['Kostenlos, mit einem freiwilligen Unterstützer-Abo', `${a.app} ist kostenlos, und jede Funktion geht ohne Bezahlung. Unterstützer ist ein freiwilliges Monatsabo, das hilft, die App am Laufen zu halten. Es verlängert sich jeden Monat automatisch, bis du kündigst. Wenn du im App Store oder bei Google Play abschließt, regelt dieser Store Zahlung, Verlängerung, Kündigung und Erstattung nach seinen eigenen Bedingungen. Wenn du im Web abschließt, kannst du jederzeit per E-Mail an ${a.email} kündigen.`],
    ['Deine Daten', 'Deine Einträge gehören dir. Wie sie gespeichert, gesichert und, nur wenn du es willst, für die Forschung geteilt werden, steht in der Datenschutzerklärung.'],
    ['Faire Nutzung', `Nutze ${a.app} für deine eigene Verlaufskontrolle oder für jemanden, den du betreust, mit dessen Erlaubnis. Versuche nicht, die App zu stören oder zu überlasten oder auf die Daten anderer zuzugreifen.`],
    ['Keine Garantie', `${a.app} wird so bereitgestellt, wie sie ist. Wir arbeiten daran, dass sie stimmt und läuft, können aber nicht versprechen, dass sie immer verfügbar oder fehlerfrei ist. Bewahre eine eigene Kopie von allem Wichtigen auf: Du kannst deine Einträge in den Einstellungen exportieren. Soweit gesetzlich zulässig, haftet ${a.app} nicht für Verluste, die aus der Nutzung entstehen.`],
    ['Änderungen', 'Wenn sich diese Bedingungen ändern, steht die neue Fassung hier mit neuem Datum.'],
  ],
  privacy: 'Datenschutzerklärung', privacyLink: 'Datenschutzerklärung lesen',
  apple: `Wenn du ${a.app} aus Apples App Store hast, gelten zusätzlich Apples Standard-Lizenzbedingungen.`, appleLink: 'Apples Standard-Lizenzbedingungen',
  questions: `Fragen? Schreib an ${a.email}.`,
});
const ES = (a: TermsApp): TermsText => ({
  title: 'Condiciones de uso', appleTitle: 'Compras en la App Store', updated: 'Última actualización: 4 de diciembre de 2026',
  intro: `Estas condiciones cubren tu uso de ${a.app}, una aplicación gratuita para personas que viven con ${a.condition}, hecha por ${a.maker}. Al usar ${a.app} las aceptas. Si no estás de acuerdo, por favor no uses la aplicación.`,
  sections: [
    ['No es consejo médico', `${a.app} te ayuda a llevar tus propias notas y registros. No diagnostica, no trata ni da consejo médico, y cualquier puntuación que muestre es solo para tu seguimiento personal, no una evaluación clínica. Sigue siempre el consejo de tu médico y, en una emergencia, llama al número de emergencias de tu zona.`],
    ['Gratis, con una suscripción de apoyo opcional', `${a.app} es gratis y todas las funciones sirven sin pagar. El apoyo es una suscripción mensual opcional que ayuda a mantener la aplicación. Se renueva automáticamente cada mes hasta que la canceles. Si te suscribes en la App Store o en Google Play, esa tienda gestiona el pago, la renovación, la cancelación y los reembolsos según sus propias condiciones. Si te suscribes en la web, puedes cancelar cuando quieras escribiendo a ${a.email}.`],
    ['Tus datos', 'Tus registros son tuyos. Cómo se guardan, se respaldan y, solo si tú lo eliges, se comparten para investigación se explica en la política de privacidad.'],
    ['Usar la aplicación con respeto', `Usa ${a.app} para tu propio seguimiento, o para alguien a quien cuidas, con su permiso. No intentes romper ni sobrecargar la aplicación, ni acceder a los datos de otras personas.`],
    ['Sin garantías', `${a.app} se ofrece tal como es. Trabajamos para que sea correcta y funcione, pero no podemos prometer que siempre esté disponible o sin errores. Guarda tu propia copia de lo importante: puedes exportar tus registros en Ajustes. En la medida que permita la ley, ${a.app} no se hace responsable de pérdidas derivadas de su uso.`],
    ['Cambios', 'Si estas condiciones cambian, la nueva versión se publicará aquí con una nueva fecha.'],
  ],
  privacy: 'Política de privacidad', privacyLink: 'Leer la política de privacidad',
  apple: `Si conseguiste ${a.app} en la App Store de Apple, también se aplican las condiciones de licencia estándar de Apple.`, appleLink: 'Condiciones de licencia estándar de Apple',
  questions: `¿Preguntas? Escribe a ${a.email}.`,
});

export function termsText(lang: TermsLang, app: TermsApp): TermsText {
  return ({ en: EN, fr: FR, 'fr-vous': FR_VOUS, de: DE, es: ES }[lang])(app);
}
export const APPLE_EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

/** The page body: the sections, the Apple note before Changes, and a privacy link under Your data. */
export function TermsOfUse({ lang, app }: { lang: TermsLang; app: TermsApp }) {
  const t = termsText(lang, app); const [notMedical, free, data, fair, none, changes] = t.sections;
  const sec = ([h, b]: [string, string], extra?: React.ReactNode) => <><h3>{h}</h3><p>{b}{extra}</p></>;
  return <article className="stack text-sm privacy"><p className="fine-print text-muted-foreground">{t.updated}</p><p>{t.intro}</p>
    {sec(notMedical)}{sec(free)}{sec(data, <> <Link className="underline" to="/privacy">{t.privacyLink}</Link></>)}{sec(fair)}{sec(none)}
    {sec([t.appleTitle, t.apple], <> <a className="underline" href={APPLE_EULA} target="_blank" rel="noopener noreferrer">{t.appleLink}</a></>)}
    {sec(changes)}<p>{t.questions}</p></article>;
}
export function TermsBody({ lang, app }: { lang: TermsLang; app: TermsApp }) {
  return <main className="stack"><section className="surface"><h1 className="text-2xl mb-4">{termsText(lang, app).title}</h1><TermsOfUse lang={lang} app={app}/></section></main>;
}
