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
    
    const link = await prisma.link.findUnique({
      where: { id }
    })
    
    if (!link) {
      return NextResponse.json(
        { error: 'Link not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(link)
  } catch (error) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth()
    const { id } = await params
    const data = await request.json()
    
    const link = await prisma.link.update({
      where: { id },
      data: {
        slug: data.slug,
        defaultTargetUrl: data.defaultTargetUrl,
        safeFallbackUrl: data.safeFallbackUrl || null,
        countryRules: JSON.stringify(data.countryRules || []),
        blockedCountries: JSON.stringify(data.blockedCountries || []),
        vpnFilterCountries: JSON.stringify(data.vpnFilterCountries || [])
      }
    })
    
    return NextResponse.json(link)
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to update link' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth()
    const { id } = await params
    
    await prisma.link.delete({
      where: { id }
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete link' },
      { status: 500 }
    )
  }
}