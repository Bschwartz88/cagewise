const paths = {
  pencil: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  erase: 'M9 6h11v12H9l-6-6 6-6zM12 10l4 4M16 10l-4 4',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2',
  close: 'M6 6l12 12M18 6L6 18',
  theme: 'M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z',
  settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  help: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.01M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
} as const;

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 28 28">
      <path d="M0 0h28v13H13v15H0z" fill="var(--text)" />
      <path d="M15 15h13v13H15z" fill="var(--accent)" />
    </svg>
  );
}
