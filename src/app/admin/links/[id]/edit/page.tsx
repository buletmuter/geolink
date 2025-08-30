'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

interface CountryRule {
  countryCode: string
  targetUrl: string
}

interface LinkData {
  id: string
  slug: string
  defaultTargetUrl: string
  safeFallbackUrl: string | null
  countryRules: string
  blockedCountries: string
  vpnFilterCountries: string
}

export default function EditLinkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    slug: '',
    defaultTargetUrl: '',
    safeFallbackUrl: '',
    countryRules: [] as CountryRule[],
    blockedCountries: [] as string[],
    vpnFilterCountries: [] as string[]
  })
  
  const [newCountryRule, setNewCountryRule] = useState({ countryCode: '', targetUrl: '' })
  const [newBlockedCountry, setNewBlockedCountry] = useState('')
  const [newVpnFilterCountry, setNewVpnFilterCountry] = useState('')
  
  useEffect(() => {
    fetchLink()
  }, [id])
  
  const fetchLink = async () => {
    try {
      const response = await fetch(`/api/admin/links/${id}`)
      if (response.ok) {
        const link: LinkData = await response.json()
        setFormData({
          slug: link.slug,
          defaultTargetUrl: link.defaultTargetUrl,
          safeFallbackUrl: link.safeFallbackUrl || '',
          countryRules: JSON.parse(link.countryRules || '[]'),
          blockedCountries: JSON.parse(link.blockedCountries || '[]'),
          vpnFilterCountries: JSON.parse(link.vpnFilterCountries || '[]')
        })
      }
    } catch (error) {
      console.error('Failed to fetch link:', error)
    }
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      const response = await fetch(`/api/admin/links/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      
      if (response.ok) {
        router.push('/admin')
      } else {
        alert('Failed to update link')
      }
    } catch (error) {
      alert('An error occurred')
    } finally {
      setLoading(false)
    }
  }
  
  const addCountryRule = () => {
    if (newCountryRule.countryCode && newCountryRule.targetUrl) {
      setFormData({
        ...formData,
        countryRules: [...formData.countryRules, newCountryRule]
      })
      setNewCountryRule({ countryCode: '', targetUrl: '' })
    }
  }
  
  const removeCountryRule = (index: number) => {
    setFormData({
      ...formData,
      countryRules: formData.countryRules.filter((_, i) => i !== index)
    })
  }
  
  const addBlockedCountry = () => {
    if (newBlockedCountry && !formData.blockedCountries.includes(newBlockedCountry)) {
      setFormData({
        ...formData,
        blockedCountries: [...formData.blockedCountries, newBlockedCountry]
      })
      setNewBlockedCountry('')
    }
  }
  
  const removeBlockedCountry = (country: string) => {
    setFormData({
      ...formData,
      blockedCountries: formData.blockedCountries.filter(c => c !== country)
    })
  }
  
  const addVpnFilterCountry = () => {
    if (newVpnFilterCountry && !formData.vpnFilterCountries.includes(newVpnFilterCountry)) {
      setFormData({
        ...formData,
        vpnFilterCountries: [...formData.vpnFilterCountries, newVpnFilterCountry]
      })
      setNewVpnFilterCountry('')
    }
  }
  
  const removeVpnFilterCountry = (country: string) => {
    setFormData({
      ...formData,
      vpnFilterCountries: formData.vpnFilterCountries.filter(c => c !== country)
    })
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center">
            <Button
              variant="ghost"
              onClick={() => router.push('/admin')}
              className="mr-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Edit Link</h1>
          </div>
        </div>
      </header>
      
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-6 bg-white shadow rounded-lg p-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Slug
            </label>
            <input
              type="text"
              required
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              placeholder="my-link"
            />
            <p className="mt-1 text-sm text-gray-500">Will be accessible at /l/{formData.slug || 'slug'}</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Default Target URL
            </label>
            <input
              type="url"
              required
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
              value={formData.defaultTargetUrl}
              onChange={(e) => setFormData({ ...formData, defaultTargetUrl: e.target.value })}
              placeholder="https://example.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Safe Fallback URL (Optional)
            </label>
            <input
              type="url"
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
              value={formData.safeFallbackUrl}
              onChange={(e) => setFormData({ ...formData, safeFallbackUrl: e.target.value })}
              placeholder="https://safe-page.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Country Rules
            </label>
            <div className="space-y-2">
              {formData.countryRules.map((rule, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                  <span className="text-sm">{rule.countryCode} → {rule.targetUrl}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeCountryRule(index)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                className="flex-none w-24 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                placeholder="US"
                value={newCountryRule.countryCode}
                onChange={(e) => setNewCountryRule({ ...newCountryRule, countryCode: e.target.value.toUpperCase() })}
              />
              <input
                type="url"
                className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                placeholder="https://us-target.com"
                value={newCountryRule.targetUrl}
                onChange={(e) => setNewCountryRule({ ...newCountryRule, targetUrl: e.target.value })}
              />
              <Button type="button" onClick={addCountryRule}>Add</Button>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Blocked Countries
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {formData.blockedCountries.map((country) => (
                <span key={country} className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-red-100 text-red-800">
                  {country}
                  <button
                    type="button"
                    onClick={() => removeBlockedCountry(country)}
                    className="ml-2 text-red-600 hover:text-red-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                placeholder="NL"
                value={newBlockedCountry}
                onChange={(e) => setNewBlockedCountry(e.target.value.toUpperCase())}
              />
              <Button type="button" onClick={addBlockedCountry}>Add</Button>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              VPN/Proxy Filter Countries (Prototype)
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {formData.vpnFilterCountries.map((country) => (
                <span key={country} className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                  {country}
                  <button
                    type="button"
                    onClick={() => removeVpnFilterCountry(country)}
                    className="ml-2 text-yellow-600 hover:text-yellow-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                placeholder="US"
                value={newVpnFilterCountry}
                onChange={(e) => setNewVpnFilterCountry(e.target.value.toUpperCase())}
              />
              <Button type="button" onClick={addVpnFilterCountry}>Add</Button>
            </div>
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/admin')}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}