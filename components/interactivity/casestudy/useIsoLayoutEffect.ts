import { useEffect, useLayoutEffect } from 'react';

/** useLayoutEffect warns on the server, so it's useEffect there. */
export const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
