'use client'
import React, { use } from 'react'
import Browse from '../component/Browse'
import AppShell from '../component/shell/AppShell'

const BrowsePage = ({ searchParams }) => {
  // The top bar's search lands here as ?q=.
  const params = use(searchParams)
  const q = typeof params?.q === 'string' ? params.q : ''
  return (
    <AppShell>
      <Browse initialQuery={q} />
    </AppShell>
  )
}

export default BrowsePage
