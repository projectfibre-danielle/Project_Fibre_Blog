import React from 'react';

interface FolderCardProps {
  as?: 'div' | 'article' | 'section' | 'aside';
  tabLabel: React.ReactNode;
  variant?: 'default' | 'plum';
  interactive?: boolean;
  className?: string;
  bodyClassName?: string;
  tabClassName?: string;
  children: React.ReactNode;
}

export const FolderCard: React.FC<FolderCardProps> = ({
  as: Component = 'div',
  tabLabel,
  variant = 'default',
  interactive = false,
  className = '',
  bodyClassName = '',
  tabClassName = '',
  children,
}) => {
  return (
    <Component
      className={`folder-shell ${variant === 'plum' ? 'folder-shell-plum' : ''} ${
        interactive ? 'folder-shell-interactive' : ''
      } ${className}`}
    >
      <div className="folder-back-flap" aria-hidden="true" />
      <div className={`folder-tab ${tabClassName}`}>
        <span className="truncate">{tabLabel}</span>
      </div>
      <div className={`folder-body ${bodyClassName}`}>{children}</div>
    </Component>
  );
};
