import { useReadingLanguage } from './reading-language';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** Learn topics as wrapping pills: every topic is visible at once, nothing scrolls sideways. */
export function TopicNavigation({ topics, value, onChange }: {
  topics: string[];
  value: string;
  onChange: (topic: string) => void;
}) {const {text:readText}=useReadingLanguage();
  return <PillRow label={readText("Learn topics")}>
    {topics.map(topic => <Button key={topic} variant={value === topic ? 'soft' : 'ghost'} aria-pressed={value === topic} onClick={() => onChange(topic)}>{readText(topic)}</Button>)}
  </PillRow>;
}

/** A row of pill buttons that wraps onto more lines instead of scrolling sideways. */
export function PillRow({ label, children }: { label: string; children: ReactNode }) {const {text:readText}=useReadingLanguage();
  return <nav aria-label={readText(label)} className="tab-row" data-testid="pill-row">{children}</nav>;
}
