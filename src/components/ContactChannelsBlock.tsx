import type {CSSProperties} from 'react';
import {Mail, MapPin, Phone} from 'lucide-react';
import {CHAPTER_CONTACT} from '../data/chapter';

interface ContactChannelsBlockProps {
  includeCampusInfo?: boolean;
  revealRows?: boolean;
  baseDelayMs?: number;
}

function SocialPlatformIcon({id}: {id: 'instagram' | 'facebook' | 'linkedin'}) {
  if (id === 'instagram') {
    return (
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }

  if (id === 'facebook') {
    return (
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    );
  }

  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

export function SocialLinksRow({className = ''}: {className?: string}) {
  return (
    <div className={`contact-social-row ${className}`.trim()}>
      {CHAPTER_CONTACT.socials.map((social) => (
        <a
          key={social.id}
          href={social.href}
          target="_blank"
          rel="noopener noreferrer"
          className="contact-social-link"
          aria-label={`IEEE Computer Society BAU on ${social.label}`}
          title={social.label}
        >
          <SocialPlatformIcon id={social.id} />
          <span className="sr-only">{social.label}</span>
        </a>
      ))}
    </div>
  );
}

export function ContactChannelsBlock({
  includeCampusInfo = true,
  revealRows = true,
  baseDelayMs = 210,
}: ContactChannelsBlockProps) {
  const rowMotion = (step: number) =>
    revealRows
      ? {
          'data-reveal': 'slide-left',
          style: {'--reveal-delay': `${baseDelayMs + step * 70}ms`} as CSSProperties,
        }
      : {};

  return (
    <div className="contact-details-block">
      <div className="contact-detail-row" {...rowMotion(0)}>
        <div className="fact-label">Official Chapter Email</div>
        <div className="fact-value">
          <a href={CHAPTER_CONTACT.emailHref} className="contact-detail-link">
            <Mail size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>{CHAPTER_CONTACT.email}</span>
          </a>
        </div>
      </div>

      <div className="contact-detail-row" {...rowMotion(1)}>
        <div className="fact-label">Phone Numbers</div>
        <div className="contact-phone-list">
          {CHAPTER_CONTACT.phones.map((phone) => (
            <a
              key={phone.href}
              href={phone.href}
              className="contact-detail-link tabular-nums"
            >
              <Phone size={14} strokeWidth={1.85} aria-hidden="true" />
              <span>{phone.display}</span>
            </a>
          ))}
        </div>
      </div>

      <div className="contact-detail-row" {...rowMotion(2)}>
        <div className="fact-label">Social Media</div>
        <SocialLinksRow />
      </div>

      {includeCampusInfo && (
        <>
          <div className="contact-detail-row" {...rowMotion(3)}>
            <div className="fact-label">Campus Location</div>
            <div className="fact-value contact-location-value">
              <MapPin size={15} strokeWidth={1.85} aria-hidden="true" />
              <span>{CHAPTER_CONTACT.location}</span>
            </div>
          </div>
          <div className="contact-detail-row" {...rowMotion(4)}>
            <div className="fact-label">Student Hours</div>
            <div className="fact-value">Sunday – Thursday · 10:00 – 15:00 EET</div>
          </div>
        </>
      )}
    </div>
  );
}
