import {useRef, useState, type CSSProperties} from 'react';
import {CONTACT_TOPICS} from '../data/chapter';
import {MaskedHeadline} from '../motion/MotionPrimitives';
import {usePageLifecycle, useScrollReveal} from '../motion/usePageMotion';
import type {ContactMessage} from '../types/submissions';
import {ContactChannelsBlock} from './ContactChannelsBlock';
import {SiteFooter} from './SiteFooter';

interface ContactPageProps {
  isOpen: boolean;
  isTransitioning?: boolean;
}

export function ContactPage({isOpen, isTransitioning = false}: ContactPageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const {stageReady, cycleKey, reducedMotion} = usePageLifecycle(isOpen, isTransitioning);

  const [topic, setTopic] = useState<string>(CONTACT_TOPICS[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<ContactMessage | null>(null);

  useScrollReveal(
    sectionRef,
    isOpen,
    stageReady,
    reducedMotion,
    `${cycleKey}-${Boolean(submitted)}`,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedMessage.length < 10) {
      setError('Please enter a message of at least 10 characters.');
      return;
    }

    setError('');
    setSubmitted({
      name: trimmedName,
      email: trimmedEmail,
      topic,
      message: trimmedMessage,
    });
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="subpage-container">
        <div className="split-page-grid">
          <div className="split-page-info">
            <p
              className="subpage-kicker"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              Reach Out · Al-Balqa Applied University
            </p>

            <MaskedHeadline
              as="h1"
              text="Contact Us"
              className="subpage-title"
              active={stageReady}
              reducedMotion={reducedMotion}
              baseDelayMs={45}
              staggerMs={55}
            />

            <p
              className="subpage-intro"
              data-reveal="rise"
              style={{'--reveal-delay': '140ms'} as CSSProperties}
            >
              Questions about upcoming workshops, industry collaborations, speaker talks,
              or chapter partnerships? Write directly to the IEEE Computer Society BAU team.
            </p>

            <ContactChannelsBlock includeCampusInfo={true} revealRows={true} />
          </div>

          <div
            className="split-page-form-wrap"
            data-reveal="scale-settle"
            style={{'--reveal-delay': '120ms'} as CSSProperties}
          >
            {submitted ? (
              <div className="reg-confirmation motion-confirm-enter" role="status">
                <h2 className="reg-confirmation-title">Message Validated</h2>
                <p className="reg-confirmation-body">
                  Thank you, {submitted.name}. Your {submitted.topic.toLowerCase()} note has
                  passed this page&apos;s validation. It has not been sent or stored because
                  backend integration is not enabled yet.
                </p>
                <button
                  type="button"
                  className="subpage-secondary-btn"
                  onClick={() => {
                    setSubmitted(null);
                    setMessage('');
                  }}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form className="page-options" onSubmit={handleSubmit} noValidate>
                <div>
                  <div className="opt-group-label">
                    <span>Inquiry Topic</span>
                    <span className="opt-group-value">{topic}</span>
                  </div>
                  <div className="opt-chips">
                    {CONTACT_TOPICS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`opt-chip ${topic === item ? 'is-selected' : ''}`}
                        onClick={() => setTopic(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="reg-form-grid">
                  <label className="reg-field">
                    <span className="reg-label">Full Name</span>
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="e.g. Tariq Al-Mansoor"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </label>

                  <label className="reg-field">
                    <span className="reg-label">Email Address</span>
                    <input
                      type="email"
                      className="reg-input"
                      placeholder="name@bau.edu.jo"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </label>

                  <label className="reg-field is-full">
                    <span className="reg-label">Message</span>
                    <textarea
                      className="reg-textarea"
                      rows={5}
                      placeholder="Share your question, workshop proposal, or collaboration details..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </label>
                </div>

                {error && (
                  <p className="reg-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="reg-submit-row">
                  <button type="submit" className="join-event-btn motion-cta-btn">
                    Send Message
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <SiteFooter variant="resources-only" />
      </div>
    </section>
  );
}
