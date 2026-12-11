import Link from 'next/link'

export default function EquipmentIndexPage() {
  return (
    <div className='p-8 text-denim'>
      <h1 className='text-2xl font-bold mb-6'>Tous les équipements</h1>
      <p className='text-lg text-gray-600'>
        Vue complète de tout l'équipement de production
      </p>
      <div className='bg-white rounded-lg shadow p-6'>
        <h2 className='text-xl font-bold mb-4'>Cuves disponibles</h2>
        <p className='text-sm text-gray-500'>
          Page accessible depuis Production → Vue → Tous les équipements
        </p>
      </div>
    </div>
  )
}