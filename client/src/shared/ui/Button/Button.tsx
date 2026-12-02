import type { ButtonHTMLAttributes } from 'react';
import { Link } from 'react-router';
import type { LinkProps } from 'react-router';
import { cx } from '../../lib/cx';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm' | 'icon';

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const buttonClassName = ({ variant = 'secondary', size = 'md' }: StyleProps, extra?: string) =>
  cx(
    styles.button,
    variant !== 'secondary' && styles[variant],
    size !== 'md' && styles[size],
    extra,
  );

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & StyleProps;

export const Button = ({ variant, size, className, type = 'button', ...rest }: ButtonProps) => (
  <button type={type} className={buttonClassName({ variant, size }, className)} {...rest} />
);

export type ButtonLinkProps = LinkProps & StyleProps;

export const ButtonLink = ({ variant, size, className, ...rest }: ButtonLinkProps) => (
  <Link className={buttonClassName({ variant, size }, className)} {...rest} />
);
