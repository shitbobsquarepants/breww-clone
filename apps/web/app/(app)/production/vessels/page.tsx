import Link from 'next/link'

export default function VesselsPage() {
  return (
    <div className='p-8 text-denim'>
      <h1 className='text-2xl font-bold mb-6'>Gestion des cuves</h1>
      <p className='text-lg text-gray-600'>
        Page de gestion des cuves
      </p>
      <div className='bg-white rounded-lg shadow p-6'>
        <h2 className='text-xl font-bold mb-4'>Cuves</h2>
        <p className='text-sm text-gray-500'>
          Page accessible depuis Production → Vue → Cuves
        </p>
      </div>
    </div>
  )
}