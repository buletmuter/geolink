'use client'

import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { Edit2, Trash2, BarChart3, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Link {
  id: string
  slug: string
  defaultTargetUrl: string
  createdAt: Date
  _count: { clickEvents: number }
  dailyStats: Array<{ totalClicks: number }>
}

interface LinksListProps {
  links: Link[]
}

export function LinksList({ links: initialLinks }: LinksListProps) {
  const [links, setLinks] = useState(initialLinks)
  
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this link?')) return
    
    try {
      const response = await fetch(`/api/admin/links/${id}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        setLinks(links.filter(link => link.id !== id))
      }
    } catch (error) {
      console.error('Failed to delete link:', error)
    }
  }
  
  const getTodayClicks = (link: Link) => {
    return link.dailyStats.reduce((sum, stat) => sum + stat.totalClicks, 0)
  }
  
  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Slug
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Target URL
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Today
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Total Clicks
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Created
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {links.map((link) => (
            <tr key={link.id}>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <span className="text-sm font-medium text-gray-900">
                    /{link.slug}
                  </span>
                  <a
                    href={`/l/${link.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 text-gray-400 hover:text-gray-600"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="text-sm text-gray-900 truncate max-w-xs">
                  {link.defaultTargetUrl}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {getTodayClicks(link)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {link._count.clickEvents}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.location.href = `/admin/links/${link.id}/stats`}
                  >
                    <BarChart3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.location.href = `/admin/links/${link.id}/edit`}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(link.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {links.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No links yet. Create your first link to get started.</p>
        </div>
      )}
    </div>
  )
}