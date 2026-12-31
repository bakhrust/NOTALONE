import { ExternalLink, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { SocialLinks } from '../types';

interface SocialLinksBarProps {
  links: SocialLinks;
  compact?: boolean;
}

const PLATFORM_META: Array<{ key: keyof SocialLinks; label: string }> = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'telegram', label: 'Telegram' },
  { key: 'x', label: 'X' },
  { key: 'discord', label: 'Discord' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'website', label: 'Website' },
];

export function SocialLinksBar({ links, compact = false }: SocialLinksBarProps) {
  const [copiedDiscord, setCopiedDiscord] = useState(false);

  const present = PLATFORM_META.filter(({ key }) => {
    const val = links[key];
    return typeof val === 'string' && val.trim().length > 0;
  });

  if (present.length === 0) {
    return <p className="text-xs text-[#1d243b]/60">No social links yet.</p>;
  }

  const handleCopyDiscord = async (handle: string) => {
    try {
      await navigator.clipboard.writeText(handle);
      setCopiedDiscord(true);
      window.setTimeout(() => setCopiedDiscord(false), 1800);
    } catch {
      setCopiedDiscord(false);
    }
  };

  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-x-3 gap-y-1.5' : 'gap-x-4 gap-y-2'}`}>
      {present.map(({ key, label }) => {
        const val = links[key]!.trim();
        if (key === 'discord') {
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleCopyDiscord(val)}
              aria-label={`Copy Discord handle ${val}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d243b] hover:text-[#d94b4b] transition-colors whitespace-nowrap shrink-0 cursor-pointer underline underline-offset-4 decoration-[#1d243b]/30"
            >
              <span>Discord: {val}</span>
              {copiedDiscord ? <Check className="w-3 h-3 text-[#2e7d5f]" /> : <Copy className="w-3 h-3" />}
            </button>
          );
        }

        if (!/^https:\/\//i.test(val)) return null;

        return (
          <a
            key={key}
            href={val}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d243b] hover:text-[#d94b4b] transition-colors whitespace-nowrap shrink-0 underline underline-offset-4 decoration-[#1d243b]/30"
          >
            <span>{label}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        );
      })}
    </div>
  );
}
