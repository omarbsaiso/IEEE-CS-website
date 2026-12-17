import {ArrowUpRight, Mail, MapPin, Phone} from 'lucide-react';
import {CHAPTER_CONTACT, IEEE_RESOURCES} from '../data/chapter';
import {SocialLinksRow} from './ContactChannelsBlock';

interface SiteFooterProps {
  variant?: 'full' | 'resources-only';
}

export function SiteFooter({variant = 'full'}: SiteFooterProps) {
  return (
    <footer className={`site-footer ${variant === 'resources-only' ? 'is-compact' : ''}`}>
      {variant === 'full' ? (
        <div className="site-footer-grid">
          <div className="site-footer-col site-footer-brand-col">
            <h2 className="site-footer-heading">IEEE Computer Society · BAU</h2>
            <p className="site-footer-location">
              <MapPin size={15} strokeWidth={1.85} aria-hidden="true" />
              <span>{CHAPTER_CONTACT.location}</span>
            </p>
            <SocialLinksRow className="site-footer-socials" />
          </div>

          <div className="site-footer-col">
            <h2 className="site-footer-heading">Contact Information</h2>
            <div className="site-footer-contact-list">
              <a href={CHAPTER_CONTACT.emailHref} className="contact-detail-link">
                <Mail size={14} strokeWidth={1.85} aria-hidden="true" />
                <span>{CHAPTER_CONTACT.email}</span>
              </a>
              <div className="site-footer-phones">
                {CHAPTER_CONTACT.phones.map((phone) => (
                  <a
                    key={phone.href}
                    href={phone.href}
                    className="contact-detail-link tabular-nums"
                  >
                    <Phone size={13.5} strokeWidth={1.85} aria-hidden="true" />
                    <span>{phone.display}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="site-footer-col">
            <h2 className="site-footer-heading">IEEE Resources</h2>
            <ul className="site-footer-links">
              {IEEE_RESOURCES.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="site-footer-link"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight size={13.5} strokeWidth={1.85} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="site-footer-resources-bar">
          <h2 className="site-footer-heading">IEEE Resources</h2>
          <ul className="site-footer-links is-inline">
            {IEEE_RESOURCES.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="site-footer-link"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight size={13.5} strokeWidth={1.85} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="site-footer-bottom">
        <span>IEEE Computer Society Student Branch Chapter · Al-Balqa Applied University</span>
      </div>
    </footer>
  );
}
