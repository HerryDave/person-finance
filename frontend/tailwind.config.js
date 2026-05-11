/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      borderColor: {
        border: 'var(--border)',
      },
      backgroundColor: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: 'var(--card)',
        primary: 'var(--primary)',
        secondary: 'var(--secondary)',
        muted: 'var(--muted)',
        accent: 'var(--accent)',
        destructive: 'var(--destructive)',
      },
      textColor: {
        foreground: 'var(--foreground)',
        primary: 'var(--primary-foreground)',
        secondary: 'var(--secondary-foreground)',
        muted: 'var(--muted-foreground)',
        accent: 'var(--accent-foreground)',
        destructive: 'var(--destructive-foreground)',
        card: 'var(--card-foreground)',
        popover: 'var(--popover-foreground)',
      },
    },
  },
  plugins: [],
}
