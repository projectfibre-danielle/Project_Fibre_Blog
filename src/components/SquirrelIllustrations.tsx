import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { FolderCard } from './FolderCard';

interface SquirrelLoadingProps {
  message?: string;
  compact?: boolean;
}

export const SquirrelLoading: React.FC<SquirrelLoadingProps> = ({
  message = 'Unwinding the yarn stash...',
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-6 px-4' : 'py-14 px-6'
      }`}
    >
      <svg
        viewBox="0 0 200 140"
        width="224"
        height="144"
        className={
          compact
            ? 'w-36 h-24 block shrink-0 overflow-visible'
            : 'w-48 h-32 sm:w-56 sm:h-36 block shrink-0 overflow-visible'
        }
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Soft studio floor shadow */}
        <ellipse
          cx="102"
          cy="122"
          rx="68"
          ry="7"
          fill="hsl(var(--border))"
          fillOpacity="0.35"
        />

        {/* Trailing yarn strand connecting squirrel paw to rolling yarn ball */}
        <path
          d="M 102 104 C 114 115, 128 118, 144 114"
          stroke="hsl(var(--primary))"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Squirrel bushy curved tail (animated gently) */}
        <g className="squirrel-tail-animate">
          <path
            d="M 56 105 C 32 102, 22 78, 30 56 C 36 39, 54 32, 64 42 C 70 49, 66 61, 56 64 C 49 66, 48 77, 56 88 Z"
            fill="hsl(var(--secondary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M 38 68 C 38 56, 46 47, 55 46"
            stroke="hsl(var(--foreground))"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Squirrel seated body */}
        <path
          d="M 56 112 C 54 88, 66 72, 82 72 C 95 72, 102 88, 98 112 Z"
          fill="hsl(var(--card))"
          stroke="hsl(var(--foreground))"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Belly highlight */}
        <path
          d="M 79 80 C 88 84, 91 96, 88 109"
          stroke="hsl(var(--primary))"
          strokeOpacity="0.5"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Squirrel head & tufted ears */}
        <path
          d="M 74 52 L 71 38 L 81 47 L 87 38 L 91 50 C 98 54, 102 63, 98 71 C 94 78, 82 79, 73 75 C 65 71, 66 57, 74 52 Z"
          fill="hsl(var(--card))"
          stroke="hsl(var(--foreground))"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Eye & cute nose */}
        <circle cx="88" cy="60" r="2.4" fill="hsl(var(--foreground))" />
        <circle cx="99.5" cy="65" r="2.2" fill="hsl(var(--primary))" />

        {/* Back leg */}
        <path
          d="M 62 112 C 62 106, 74 106, 77 113 L 86 114"
          stroke="hsl(var(--foreground))"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Playful batting paw */}
        <g className="squirrel-paw-animate">
          <path
            d="M 90 83 C 102 80, 114 84, 121 92"
            stroke="hsl(var(--foreground))"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle
            cx="122"
            cy="93"
            r="4.2"
            fill="hsl(var(--card))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2.2"
          />
        </g>

        {/* Bouncing yarn ball */}
        <g className="yarn-ball-animate">
          <circle
            cx="146"
            cy="103"
            r="16"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2.4"
          />
          <path
            d="M 134 96 Q 146 90 158 96"
            stroke="hsl(var(--primary-foreground))"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 132 104 Q 146 112 160 103"
            stroke="hsl(var(--primary-foreground))"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 138 89 Q 147 103 141 117"
            stroke="hsl(var(--primary-foreground))"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 152 89 Q 144 103 153 116"
            stroke="hsl(var(--primary-foreground))"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>

      <p className="mt-2 font-mono text-xs sm:text-sm font-semibold text-muted-foreground tracking-wide">
        {message}
      </p>
    </div>
  );
};

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Unwinding the yarn stash...',
}) => {
  return (
    <section className="knitted-dot-mesh min-h-[55vh] flex items-center justify-center px-4 py-16">
      <FolderCard
        tabLabel="Loading Studio File"
        className="w-full max-w-md"
        bodyClassName="p-6 sm:p-8"
      >
        <SquirrelLoading message={message} />
      </FolderCard>
    </section>
  );
};

interface NotFound404Props {
  onReturnHome: () => void;
}

export const NotFound404: React.FC<NotFound404Props> = ({ onReturnHome }) => {
  return (
    <section className="knitted-dot-mesh min-h-[72vh] flex items-center justify-center px-4 sm:px-6 py-14 sm:py-20">
      <FolderCard
        tabLabel="Error · 404"
        className="w-full max-w-2xl"
        bodyClassName="p-7 sm:p-12 text-center"
      >
        <div className="folder-crease pt-4 -mt-2 flex flex-col items-center">
          {/* Expressive illustration: Squirrel tangled in yarn threads */}
          <svg
            viewBox="0 0 280 170"
            width="288"
            height="176"
            role="img"
            className="w-60 h-36 sm:w-72 sm:h-44 block shrink-0 overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Illustration of a squirrel playfully tangled in yarn threads"
          >
            {/* Floor shadow */}
            <ellipse
              cx="140"
              cy="150"
              rx="105"
              ry="9"
              fill="hsl(var(--border))"
              fillOpacity="0.35"
            />

            {/* Back tangled loops of yarn */}
            <path
              d="M 44 134 C 32 104, 72 78, 96 106 C 118 132, 68 156, 52 128 C 38 104, 86 58, 138 78 C 176 92, 228 62, 238 104 C 246 136, 198 154, 184 128"
              stroke="hsl(var(--primary))"
              strokeOpacity="0.55"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M 60 92 C 88 54, 152 46, 186 78 C 216 106, 250 132, 212 146"
              stroke="hsl(var(--foreground))"
              strokeOpacity="0.45"
              strokeWidth="2.2"
              strokeDasharray="6 5"
              strokeLinecap="round"
            />

            {/* Squirrel tail peeking from yarn tangle */}
            <path
              d="M 96 124 C 66 122, 54 94, 66 68 C 74 48, 96 42, 108 55 C 116 64, 110 78, 97 81 C 88 83, 89 96, 98 108 Z"
              fill="hsl(var(--secondary))"
              stroke="hsl(var(--foreground))"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />

            {/* Tangled squirrel body */}
            <path
              d="M 98 134 C 96 104, 110 86, 130 86 C 148 86, 156 106, 152 134 Z"
              fill="hsl(var(--card))"
              stroke="hsl(var(--foreground))"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />

            {/* Head tilted in cute confusion */}
            <path
              d="M 118 60 L 114 43 L 127 54 L 135 42 L 140 57 C 150 61, 154 72, 149 82 C 144 90, 128 92, 117 87 C 107 81, 108 66, 118 60 Z"
              fill="hsl(var(--card))"
              stroke="hsl(var(--foreground))"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Wide surprised eye & nose */}
            <circle cx="136" cy="69" r="3" fill="hsl(var(--foreground))" />
            <circle cx="137" cy="68" r="1" fill="hsl(var(--card))" />
            <circle cx="151" cy="75" r="2.5" fill="hsl(var(--primary))" />

            {/* Paws holding tangled yarn */}
            <path
              d="M 140 100 C 154 96, 166 101, 170 110"
              stroke="hsl(var(--foreground))"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M 122 103 C 110 101, 102 109, 105 117"
              stroke="hsl(var(--foreground))"
              strokeWidth="2.6"
              strokeLinecap="round"
            />

            {/* Unwound ball of yarn on right */}
            <circle
              cx="212"
              cy="126"
              r="18"
              fill="hsl(var(--primary))"
              stroke="hsl(var(--foreground))"
              strokeWidth="2.5"
            />
            <path
              d="M 197 121 Q 212 113 226 121"
              stroke="hsl(var(--primary-foreground))"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 196 130 Q 212 138 228 128"
              stroke="hsl(var(--primary-foreground))"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 204 110 Q 214 126 208 143"
              stroke="hsl(var(--primary-foreground))"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Foreground yarn strands criss-crossing over the squirrel's lap */}
            <path
              d="M 80 120 C 106 104, 152 116, 195 130"
              stroke="hsl(var(--primary))"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M 92 140 C 122 126, 156 100, 178 126 C 190 140, 164 148, 146 132"
              stroke="hsl(var(--foreground))"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Tiny yarn loop resting on ear */}
            <path
              d="M 124 46 C 134 33, 154 36, 150 51"
              stroke="hsl(var(--primary))"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>

          <div className="font-mono text-xs font-semibold uppercase tracking-widest text-primary mt-2">
            Page Not Found · 404
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl text-foreground mt-2">
            Tangled in the yarn stash
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-md leading-relaxed">
            Looks like a curious squirrel ran off with this thread! The page or blog post you were looking for doesn’t exist or may have moved.
          </p>

          <button
            type="button"
            onClick={onReturnHome}
            className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-full glossy-primary text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
          >
            <ArrowLeft size={16} />
            <span>Back to Blog Home</span>
          </button>
        </div>
      </FolderCard>
    </section>
  );
};
