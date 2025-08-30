import { requireAuth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { LinksList } from '@/components/links-list'
import { CreateLinkButton } from '@/components/create-link-button'
import { LogoutButton } from '@/components/logout-button'

export default async function AdminDashboard() {
  await requireAuth()
  
  const links = await prisma.link.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { clickEvents: true }
      },
      dailyStats: {
        where: {
          date: {
            gte: new Date(new Date().setHours(0, 0, 0, 0))
          }
        }
      }
    }
  })
  
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <LogoutButton />
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">Links</h2>
          <CreateLinkButton />
        </div>
        
        <LinksList links={links} />
      </main>
    </div>
  )
}