import { useReadingLanguage } from './reading-language';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function TopicNavigation({ topics, value, onChange }: {
  topics: string[];
  value: string;
  onChange: (topic: string) => void;
}) {const {text:readText,locale,template,number}=useReadingLanguage();
  return <ScrollRow label={readText("Learn topics")} noun="topics">
    {topics.map(topic => <Button key={topic} variant={value === topic ? 'soft' : 'ghost'} aria-pressed={value === topic} onClick={() => onChange(topic)} onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}>{readText(topic)}</Button>)}
  </ScrollRow>;
}

/** Horizontal pill row that shows arrows only when items overflow. */
export function ScrollRow({ label, noun = 'options', children }: { label: string; noun?: string; children: ReactNode }) {const {text:readText,locale,template,number}=useReadingLanguage();
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ overflow: false, left: false, right: false });

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const measure = () => setEdges({
      overflow: element.scrollWidth > element.clientWidth + 2,
      left: element.scrollLeft > 2,
      right: element.scrollLeft + element.clientWidth < element.scrollWidth - 2,
    });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener('resize', measure);
    element.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      element.removeEventListener('scroll', measure);
    };
  }, []);

  function scroll(direction: number) {
    const element = row.current;
    if (!element) return;
    element.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return <nav aria-label={readText(label)} className={`grid items-start gap-1 mb-[22px] ${edges.overflow ? 'grid-cols-[44px_minmax(0,1fr)_44px]' : 'grid-cols-[minmax(0,1fr)]'}`}>
    {edges.overflow && <Button variant="soft" size="icon" className="h-11 w-11 rounded-full" aria-label={readText(`Scroll ${noun} left`)} title={readText(`Scroll ${noun} left`)} disabled={!edges.left} onClick={() => scroll(-1)}><ChevronLeft /></Button>}
    <div ref={row} className="tab-row !mb-0 min-w-0">
      {readText(children)}
    </div>
    {edges.overflow && <Button variant="soft" size="icon" className="h-11 w-11 rounded-full" aria-label={readText(`Scroll ${noun} right`)} title={readText(`Scroll ${noun} right`)} disabled={!edges.right} onClick={() => scroll(1)}><ChevronRight /></Button>}
  </nav>;
}