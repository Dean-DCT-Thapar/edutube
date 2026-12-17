'use client'
import React, { use } from 'react'
import Browse from '../component/Browse'
import StudentFrame from '../component/StudentFrame'

const BrowsePage = ({ searchParams }) => {
  // The top bar's search lands here as ?q=.
  const params = use(searchParams)
  const q = typeof params?.q === 'string' ? params.q : ''
  return (
    <StudentFrame oldFrame="block" footer>
      <Browse initialQuery={q} />
    </StudentFrame>
  )
}

export default BrowsePage
