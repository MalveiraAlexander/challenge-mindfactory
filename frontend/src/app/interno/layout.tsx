'use client';

import { ReactNode } from 'react';
import ThemeRegistry from '@/theme/ThemeRegistry';
import { internalTheme } from '@/theme/themes';

export default function InternoLayout({ children }: { children: ReactNode }) {
  return <ThemeRegistry theme={internalTheme}>{children}</ThemeRegistry>;
}
