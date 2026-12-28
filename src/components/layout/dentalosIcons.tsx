const PATHS: Record<string, string> = {
  Dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Patients: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-4-4',
  Appointments: 'M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18',
  Clinical: 'M12 5c-8-7-12 1-8 9l3 7 5-8 5 8 3-7c4-8 0-16-8-9z',
  Billing: 'M3 5h18v14H3z M3 10h18 M6 15h4',
  Pharmacy: 'M5 19a5 5 0 0 1 0-7l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7 0 M9 9l6 6',
  Reports: 'M3 3v18h18 M7 17v-6 M12 17V6 M17 17V9',
  Settings: 'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5 5l3 3 M16 16l3 3 M5 19l3-3 M16 8l3-3 M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10',
  view: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  edit: 'M4 16l12-12 4 4L8 20H4z M13 7l4 4',
  print: 'M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v7H6z',
};

export function DesignIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] || PATHS.Clinical} />
    </svg>
  );
}

export const NAV_ICON: Record<string, string> = {
  dashboard: 'Dashboard',
  patients: 'Patients',
  appointments: 'Appointments',
  clinical: 'Clinical',
  billing: 'Billing',
  inventory: 'Pharmacy',
  'reports-root': 'Reports',
  'settings-root': 'Settings',
};
