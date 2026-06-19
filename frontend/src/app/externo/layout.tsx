'use client';

import { ReactNode } from 'react';
import ThemeRegistry from '@/theme/ThemeRegistry';
import { externalTheme } from '@/theme/themes';

export default function ExternoLayout({ children }: { children: ReactNode }) {
  return <ThemeRegistry theme={externalTheme}>{children}</ThemeRegistry>;
}
