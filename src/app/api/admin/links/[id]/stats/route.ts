import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth()
    const { id } = await params
    
    const url = new URL(request.url)
    const fromParam = url.searchParams.get('from')
    const toParam = url.searchParams.get('to')
    
    const from = fromParam ? new Date(fromParam) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const to = toParam ? new Date(toParam) : new Date()
    
    // Get daily stats
    const dailyStats = await prisma.dailyLinkStats.findMany({
      where: {
        linkId: id,
        date: {
          gte: from,
          lte: to
        }
      },
      orderBy: { date: 'asc' }
    })
    
    // Get click events for detailed breakdown
    const clickEvents = await prisma.clickEvent.findMany({
      where: {
        linkId: id,
        occurredAt: {
          gte: from,
          lte: to
        }
      },
      select: {
        occurredAt: true,
        countryCode: true,
        result: true,
        ipType: true
      }
    })
    
    // Aggregate country data
    const countryStats: Record<string, number> = {}
    const resultStats: Record<string, number> = {}
    const ipTypeStats: Record<string, number> = {}
    
    clickEvents.forEach(event => {
      if (event.countryCode) {
        countryStats[event.countryCode] = (countryStats[event.countryCode] || 0) + 1
      }
      resultStats[event.result] = (resultStats[event.result] || 0) + 1
      if (event.ipType) {
        ipTypeStats[event.ipType] = (ipTypeStats[event.ipType] || 0) + 1
      }
    })
    
    return NextResponse.json({
      dailyStats: dailyStats.map(stat => ({
        date: stat.date,
        totalClicks: stat.totalClicks,
        byCountry: JSON.parse(stat.byCountry || '{}')
      })),
      countryStats,
      resultStats,
      ipTypeStats,
      totalClicks: clickEvents.length
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    )
  }
}