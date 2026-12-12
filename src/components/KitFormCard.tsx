import React, { useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { isAllowedKitFormAction } from '../utils/kitEmbed';

interface KitFormCardProps {
  action?: string;
  title?: string;
  description?: string;
  buttonLabel?: string;
  successMessage?: string;
}

export const KitFormCard: React.FC<KitFormCardProps> = ({
  action,
  title = 'Get the Free Draft Pack',
  description = 'Enter your email below and the drafts will be sent straight to your inbox.',
  buttonLabel = 'Send Me the Drafts',
  successMessage = 'Project Dispatched! Check your email to confirm and get your download.',
}) => {
  const verifiedAction = isAllowedKitFormAction(action);
  const inputId = useId();
  const formRef = useRef<HTMLFormElement | null>(null);

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error'
  >('idle');
  const [feedback, setFeedback] = useState('');

  if (!verifiedAction) {
    return null;
  }

  const formIdMatch = verifiedAction.match(/\/forms\/(\d+)\//i);
  const kitFormId = formIdMatch ? formIdMatch[1] : undefined;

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

      const response = await fetch(verifiedAction, {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        let errorMessage =
          'Could not complete your request right now. Please try again.';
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
          // Fallback to default message
        }
        setStatus('error');
        setFeedback(errorMessage);
        return;
      }

      setStatus('success');
      setFeedback(successMessage);
      setEmail('');
    } catch {
      if (formRef.current) {
        formRef.current.submit();
        return;
      }
      setStatus('error');
      setFeedback(
        'Network error while connecting to Kit. Please try again.'
      );
    }
  };

  return (
    <aside
      aria-label={title}
      className="not-prose my-7 rounded-2xl glossy-card border-primary/40 p-5 sm:p-6"
    >
      <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
        Free .WIF Draft Download
      </div>
      <h3 className="mt-1.5 font-heading text-xl sm:text-2xl text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>

      <form
        ref={formRef}
        action={verifiedAction}
        method="post"
        data-sv-form={kitFormId}
        onSubmit={handleSubmit}
        className="mt-4 space-y-3"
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
            className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-background/80 border border-border/80 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={status === 'submitting'}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full glossy-primary text-sm font-semibold active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
          >
            {status === 'submitting' ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <Mail size={15} aria-hidden="true" />
                <span>{buttonLabel}</span>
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
    </aside>
  );
};
