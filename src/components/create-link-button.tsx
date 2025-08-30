'use client'

import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function CreateLinkButton() {
  return (
    <Button
      onClick={() => window.location.href = '/admin/links/new'}
    >
      <Plus className="h-4 w-4 mr-2" />
      Create Link
    </Button>
  )
}