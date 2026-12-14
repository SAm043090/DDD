import React from 'react';
import { TOKEN_ASSETS, TokenType } from '../data/cards';

export type AnyTokenKind = TokenType | 'dmg1' | 'dmg3' | 'penance_front' | 'penance_back';

interface TokenIconProps {
  type: AnyTokenKind;
  size?: number;
  className?: string;
  title?: string;
}

export const TokenIcon: React.FC<TokenIconProps> = ({
  type,
  size = 24,
  className = '',
  title,
}) => {
  const asset = TOKEN_ASSETS[type];
  return (
    <img
      src={asset.image}
      alt={asset.label}
      title={title ?? asset.label}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`rounded-full object-cover shadow-md select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
