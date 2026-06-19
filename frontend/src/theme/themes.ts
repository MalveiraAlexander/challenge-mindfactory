'use client';

import { createTheme } from '@mui/material/styles';

// Internal portal: deep blue, "office" feel.
export const internalTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1a3a5c' },
    secondary: { main: '#0277bd' },
    background: { default: '#f4f6f9' },
  },
  shape: { borderRadius: 8 },
  typography: { fontFamily: 'Roboto, Arial, sans-serif' },
});

// External portal: teal/green, friendlier citizen-facing feel.
export const externalTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#00695c' },
    secondary: { main: '#ef6c00' },
    background: { default: '#f1f8f6' },
  },
  shape: { borderRadius: 12 },
  typography: { fontFamily: 'Roboto, Arial, sans-serif' },
});

// Landing.
export const landingTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#37474f' },
  },
});
