/** Session-only input to the existing calendar editor. No storage or network operation. */
export type CalendarPrefill = Readonly<{
  id: string;
  title: string;
  date: string | null;
  description: string;
  review: string;
}>;
