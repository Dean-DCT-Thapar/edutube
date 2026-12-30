'use client'
import React, { use } from 'react'
import Browse from '../component/Browse'
import BrowseCourses from '../component/browse/BrowseCourses'
import { useLook } from '../component/LookProvider'
import StudentFrame from '../component/StudentFrame'

const BrowsePage = ({ searchParams }) => {
  // The top bar's search lands here as ?q=.
  const params = use(searchParams)
  const q = typeof params?.q === 'string' ? params.q : ''
  if (useLook() === 'new') {
    const query = q.trim()
    return (
      <StudentFrame legacy={false}>
        <BrowseCourses key={query} query={query} />
      </StudentFrame>
    )
  }
  return (
    <StudentFrame oldFrame="block" footer>
      <Browse initialQuery={q} />
    </StudentFrame>
  )
}

export default BrowsePage
