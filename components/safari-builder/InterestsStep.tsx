'use client';

import { Sparkles } from 'lucide-react';
import { SAFARI_INTERESTS } from '@/lib/quotation-pricing';
import { useLanguage } from '@/contexts/LanguageContext';

interface InterestsStepProps {
  value: string[];
  onChange: (value: string[]) => void;
}

export default function InterestsStep({ value, onChange }: InterestsStepProps) {
  const { t } = useLanguage();
  const st = t.safariBuilder.style;
  const interestLabels = t.safariBuilder.interestLabels as Record<string, string>;
  const toggle = (key: string) => {
    onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-sans font-semibold text-xl sm:text-2xl text-foreground mb-1">{st.title}</h2>
        <p className="font-sans text-sm text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-muted-foreground" /> {st.subtitle}
        </p>
      </div>

      <div className="flex flex-wrap gap-3" role="group" aria-label="Safari interests">
        {SAFARI_INTERESTS.map((interest) => {
          const selected = value.includes(interest.key);
          const label = interestLabels[interest.key] || interest.label;
          return (
            <button
              key={interest.key}
              type="button"
              aria-pressed={selected}
              onClick={() => toggle(interest.key)}
              className={`font-sans text-sm font-medium px-5 py-2.5 rounded-full border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                selected
                  ? 'bg-primary border-primary text-primary-foreground shadow-sm'
                  : 'bg-background border-border text-foreground hover:border-foreground'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
