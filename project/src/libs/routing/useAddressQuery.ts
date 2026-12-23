import { useState } from 'react';
import { NavigationType, useLocation, useNavigationType, useSearchParams } from 'react-router';

import { SEARCH_PARAMS } from './constants/routes';
import { useSetSearchParam } from './useSetSearchParam';

// The text of a search field that the address keeps, so a reload or a step back finds the same list.
export function useAddressQuery(): [query: string, changeQuery: (value: string) => void] {
  const [searchParams] = useSearchParams();
  const setSearchParam = useSetSearchParam();
  const location = useLocation();
  const navigationType = useNavigationType();
  const addressQuery = searchParams.get(SEARCH_PARAMS.query) ?? '';
  // The field keeps what is typed itself: read back from the address it lags a key behind and drops letters.
  const [query, setQuery] = useState(addressQuery);
  // The field's own writes replace the entry, while a push or a back step brings the query of the entry it opens.
  const [seenLocationKey, setSeenLocationKey] = useState(location.key);
  if (location.key !== seenLocationKey) {
    setSeenLocationKey(location.key);
    if (navigationType !== NavigationType.Replace) {
      setQuery(addressQuery);
    }
  }
  const changeQuery = (value: string) => {
    setQuery(value);
    // Drawn at once: a link drawn with the older address takes a tap for a repeat and replaces the entry.
    setSearchParam(SEARCH_PARAMS.query, value || null, { flushSync: true });
  };
  return [query, changeQuery];
}
