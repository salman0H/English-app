import type { ReactNode } from 'react';

function renderInlineBold(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-extrabold text-forest-950 dark:text-parchment-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function BiDiLines({ text, compact = false }: { text: string; compact?: boolean }) {
  return (
    <div className={compact ? 'space-y-1 text-xs leading-6' : 'space-y-1.5 text-sm leading-7'}>
      {text.split('\n').map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1.5" />;
        const hasPersian = /[\u0600-\u06FF]/.test(line);
        return (
          <p
            key={idx}
            dir={hasPersian ? 'rtl' : 'ltr'}
            className={`${hasPersian ? 'text-right' : 'ltr-text'} text-forest-900 dark:text-parchment-100`}
          >
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}
