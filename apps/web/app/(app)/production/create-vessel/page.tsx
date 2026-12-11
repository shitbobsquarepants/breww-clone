'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

import { API } from '@/lib/api'
import Sidebar from '@/components/Sidebar'
import Navbar from '@/components/layout/Navbar'
import { HomeIcon, SearchIcon, PlusIcon, BellIcon, GlobeIcon, UserIcon, PencilIcon, BoxIcon } from 'lucide-react'

type VesselFormValues = {
  name: string
  capacity: number | null
  vesselType: string
  vesselGroup: string
  site: string
  showOnDashboard: boolean
  canBeTransferred: boolean
  canBeUsedForServing: boolean
}

type VesselFormErrors = {
  name?: string
  capacity?: string
  vesselType?: string
  vesselGroup?: string
  site?: string
}

const VESSEL_TYPES = [
  { value: 'fermenter', label: 'Fermenteur' },
  { value: 'brite_tank', label: 'Brite Tank' },
  { value: 'kettle', label: 'Cuve de brassage (Kettle)' },
  { value: 'barrel', label: 'Fût (Barrel)' },
  { value: 'serving_tank', label: 'Cuve de service (Serving Tank)' },
]

const VESSEL_GROUPS = [
  { value: 'primary', label: 'Primary' },
  { value: 'secondary', label: 'Secondary' },
  { value: 'storage', label: 'Storage' },
  { value: 'packaging', label: 'Packaging' },
]

export default function CreateVesselPage() {
  const [form, setForm] = useState<VesselFormValues>({
    name: '',
    capacity: null,
    vesselType: '',
    vesselGroup: '',
    site: 'Brewery',
    showOnDashboard: true,
    canBeTransferred: true,
    canBeUsedForServing: false,
  })

  const [errors, setErrors] = useState<VesselFormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const searchParams = useSearchParams()
  const fromTab = searchParams.get('from') || 'overview'

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target
    setForm(prev => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? e.target.checked
          : type === 'number'
          ? Number(value)
          : value === ''
          ? null
          : value,
    }))
  }

  const handleCheckboxChange = (name: keyof VesselFormValues) => {
    setForm(prev => ({
      ...prev,
      [name]: !prev[name],
    }))
  }

  const validate = (): boolean => {
    const newErrors: VesselFormErrors = {}

    if (!form.name?.trim()) {
      newErrors.name = 'Le nom est requis'
    }
    if (form.capacity === null || form.capacity <= 0) {
      newErrors.capacity = 'La capacité est requise et doit être supérieure à 0'
    }
    if (!form.vesselType) {
      newErrors.vesselType = 'Le type de cuve est requis'
    }
    if (!form.vesselGroup) {
      newErrors.vesselGroup = 'Le groupe de cuve est requis'
    }
    if (!form.site) {
      newErrors.site = 'Le site est requis'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    try {
      const res = await fetch(`${API}/production/vessels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          capacity: form.capacity,
          capacityUnit: 'hl',
          type: form.vesselType,
          vesselGroup: form.vesselGroup,
          site: form.site,
          status: 'available',
          showOnDashboard: form.showOnDashboard,
          canBeTransferred: form.canBeTransferred,
          canBeUsedForServing: form.canBeUsedForServing,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Erreur inconnue' }))
        setSubmitting(false)
        return
      }

      setSuccess(true)
    } catch (err) {
      setSubmitting(false)
    }
  }