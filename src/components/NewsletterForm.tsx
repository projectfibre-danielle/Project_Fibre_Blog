import React, { useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { FolderCard } from './FolderCard';

const KIT_ACTION_URL = 'https://app.kit.com/forms/10304490/subscriptions';
const KIT_SUCCESS_MESSAGE =
  'Project Dispatched! Now check your email to confirm your subscription.';

interface NewsletterFormProps {
  className?: string;
}

export const NewsletterForm: React.FC<NewsletterFormProps> = ({
  className = '',
}) => {
  const { isKraken } = useTheme();
  const inputId = useId();
  const formRef = useRef<HTMLFormElement | null>(null);

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error'
  >('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setFeedback('');

    try {
      const formData = new FormData(e.currentTarget);
      formData.set('email_address', trimmedEmail);

      const response = await fetch(KIT_ACTION_URL, {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        let errorMessage =
          'Could not complete your subscription right now. Please try again.';
        try {
          const data = (await response.json()) as {
            errors?: Record<string, string[]> | string[];
            message?: string;
          };
          if (typeof data?.message === 'string' && data.message.trim()) {
            errorMessage = data.message.trim();
          } else if (Array.isArray(data?.errors) && data.errors.length > 0) {
            errorMessage = String(data.errors[0]);
          }
        } catch {
          // Use default error message when response body is non-JSON
        }
        setStatus('error');
        setFeedback(errorMessage);
        return;
      }

      setStatus('success');
      setFeedback(KIT_SUCCESS_MESSAGE);
      setEmail('');
    } catch {
      // Fallback to native HTML POST submission if CORS/fetch is blocked by the browser
      if (formRef.current) {
        formRef.current.submit();
        return;
      }
      setStatus('error');
      setFeedback(
        'Network error while connecting to the newsletter service. Please try again.'
      );
    }
  };

  return (
    <FolderCard
      as="section"
      tabLabel="Newsletter · Dispatch"
      className={className}
      bodyClassName="overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Studio Emblem Panel */}
        <div className="lg:col-span-5 glossy-plum-panel !border-0 !border-b lg:!border-b-0 lg:!border-r !border-border/50 p-7 sm:p-9 flex flex-col justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={
                isKraken
                  ? `${import.meta.env.BASE_URL}assets/aistudio/Project_Fibre_Kraken_Style_Logo_61e8e8b8.jpeg`
                  : `${import.meta.env.BASE_URL}assets/aistudio/Project_Fibre_Brand_Logo_19b3c9c3.jpeg`
              }
              alt="Project Fibre studio seal"
              width={64}
              height={64}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border border-current/25 shrink-0"
            />
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-widest footer-accent">
                Project Fibre // Dispatch
              </div>
              <div className="font-heading text-xl sm:text-2xl mt-0.5">
                Studio Notes
              </div>
            </div>
          </div>

          <p className="text-sm leading-relaxed opacity-90">
            New weaving tutorials, free downloadable{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded border border-current/25">
              .wif
            </code>{' '}
            drafts, and updates from Project Fibre: Weave—delivered straight from
            Danielle&apos;s workbench.
          </p>
        </div>

        {/* Right Native Kit Form */}
        <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          <div className="folder-crease pt-3 -mt-2">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Free Weaving Drafts &amp; Tutorials
            </div>

            <h2 className="mt-2 font-heading text-2xl sm:text-3xl text-foreground">
              Subscribe to Project Fibre: Blog
            </h2>

            <p className="mt-2.5 text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
              Be the first to know when new posts, weaving draft guides, and fibre arts tools
              go live. No spam, unsubscribe anytime.
            </p>

            <form
              ref={formRef}
              action={KIT_ACTION_URL}
              method="post"
              data-sv-form="10304490"
              onSubmit={handleSubmit}
              className="mt-6 space-y-3"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <label htmlFor={inputId} className="sr-only">
                  Email Address
                </label>
                <input
                  id={inputId}
                  name="email_address"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') {
                      setStatus('idle');
                      setFeedback('');
                    }
                  }}
                  placeholder="Email Address"
                  aria-label="Email Address"
                  disabled={status === 'submitting'}
                  className="flex-1 min-w-0 px-5 py-3 rounded-full bg-background/75 border border-border/80 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full glossy-primary text-sm font-semibold active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
                >
                  {status === 'submitting' ? (
                    <>
                      <Loader2
                        size={15}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Subscribing...</span>
                    </>
                  ) : (
                    <>
                      <Mail size={15} aria-hidden="true" />
                      <span>Subscribe</span>
                    </>
                  )}
                </button>
              </div>

              {status === 'success' && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/70 px-4 py-3 text-sm text-foreground"
                >
                  <CheckCircle2
                    size={18}
                    className="text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{feedback}</span>
                </div>
              )}

              {status === 'error' && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/60 bg-destructive/10 px-4 py-3 text-sm text-foreground"
                >
                  <AlertCircle
                    size={18}
                    className="text-destructive shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{feedback}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </FolderCard>
  );
};
