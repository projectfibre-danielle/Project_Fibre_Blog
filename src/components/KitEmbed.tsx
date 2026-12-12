import React, { useEffect, useMemo, useRef } from 'react';
import {
  isAllowedKitScriptUrl,
  KitEmbedData,
  sanitizeKitFormHtml,
} from '../utils/kitEmbed';

interface KitEmbedProps {
  embed: KitEmbedData;
}

const KitEmbedInner: React.FC<KitEmbedProps> = ({ embed }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountedSignatureRef = useRef<string | null>(null);

  const embedSignature = useMemo(
    () =>
      JSON.stringify({
        formHtml: embed.formHtml ?? '',
        scripts: embed.scripts,
      }),
    [embed.formHtml, embed.scripts]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Avoid tearing down an active Kit form if the signature has not changed
    if (
      mountedSignatureRef.current === embedSignature &&
      container.childNodes.length > 0
    ) {
      return;
    }

    container.innerHTML = '';
    mountedSignatureRef.current = embedSignature;

    if (embed.formHtml) {
      const sanitizedHtml = sanitizeKitFormHtml(embed.formHtml);
      if (sanitizedHtml) {
        const template = document.createElement('template');
        template.innerHTML = sanitizedHtml;
        container.appendChild(template.content.cloneNode(true));
      }
    }

    for (const scriptSpec of embed.scripts) {
      const verifiedSrc = isAllowedKitScriptUrl(scriptSpec.src);
      if (!verifiedSrc) continue;

      const scriptEl = document.createElement('script');
      scriptEl.src = verifiedSrc;
      scriptEl.async = scriptSpec.async;
      for (const [key, value] of Object.entries(scriptSpec.dataAttrs)) {
        if (/^[a-z0-9_-]+$/i.test(key)) {
          scriptEl.setAttribute(`data-${key}`, value);
        }
      }
      container.appendChild(scriptEl);
    }

    return () => {
      mountedSignatureRef.current = null;
      container.innerHTML = '';
    };
  }, [embedSignature, embed.formHtml, embed.scripts]);

  return (
    <div
      ref={containerRef}
      data-kit-embed={embed.id}
      className="not-prose my-8 w-full"
    />
  );
};

export const KitEmbed = React.memo(KitEmbedInner);
