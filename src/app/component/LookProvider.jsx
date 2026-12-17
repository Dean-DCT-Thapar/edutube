'use client'
import { createContext, useContext } from 'react';

// The look the root layout picked on the server (src/utils/look.js), for client components.
const LookContext = createContext('old');

export default function LookProvider({ look, children }) {
    return <LookContext.Provider value={look === 'new' ? 'new' : 'old'}>{children}</LookContext.Provider>;
}

/** 'new' (the redesign) or 'old' (the look from before it). */
export function useLook() {
    return useContext(LookContext);
}
