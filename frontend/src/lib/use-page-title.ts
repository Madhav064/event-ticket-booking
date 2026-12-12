import { useEffect } from 'react';

/** Names the browser tab, so that tabs, bookmarks and history tell pages apart. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} | Matinee`;
  }, [title]);
}
