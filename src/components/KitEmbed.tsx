import React, { useEffect, useRef } from 'react';
import {
  isAllowedKitScriptUrl,
  KitEmbedData,
  sanitizeKitFormHtml,
} from '../utils/kitEmbed';

interface KitEmbedProps {
  embed: KitEmbedData;
}

export const KitEmbed: React.FC<KitEmbedProps> = ({ embed }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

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
      container.innerHTML = '';
    };
  }, [embed]);

  return (
    <div
      ref={containerRef}
      data-kit-embed={embed.id}
      className="not-prose my-8 w-full overflow-x-auto"
    />
  );
};
