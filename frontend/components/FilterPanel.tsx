'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Filter, 
  X, 
  Calendar,
  Globe,
  Tag,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react'

interface FilterPanelProps {
  filters: {
    category: string
    source: string
    sentiment: string
    dateFrom: string
    dateTo: string
    search: string
  }
  sources: Array<{ id: number; name: string; active: boolean }>
  categories: Array<{ id: number; name: string; type: string }>
  onFilterChange: (filters: any) => void
  onSearch: (search: string) => void
}

export function FilterPanel({ 
  filters, 
  sources, 
  categories, 
  onFilterChange, 
  onSearch 
}: FilterPanelProps) {
  const [localFilters, setLocalFilters] = useState(filters)

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...localFilters, [key]: value }
    setLocalFilters(newFilters)
    onFilterChange(newFilters)
  }

  const clearFilters = () => {
    const clearedFilters = {
      category: '',
      source: '',
      sentiment: '',
      dateFrom: '',
      dateTo: '',
      search: ''
    }
    setLocalFilters(clearedFilters)
    onFilterChange(clearedFilters)
  }

  const hasActiveFilters = Object.values(localFilters).some(value => value !== '')

  const sentimentOptions = [
    { value: 'positive', label: 'Positivo', icon: <TrendingUp className="w-4 h-4" />, color: 'text-green-600' },
    { value: 'negative', label: 'Negativo', icon: <TrendingDown className="w-4 h-4" />, color: 'text-red-600' },
    { value: 'neutral', label: 'Neutral', icon: <Minus className="w-4 h-4" />, color: 'text-gray-600' }
  ]

  const thematicCategories = categories.filter(cat => cat.type === 'thematic')
  const geographicCategories = categories.filter(cat => cat.type === 'geographic')

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="card p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Filter className="w-5 h-5 text-primary-600 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Filtros Avanzados
          </h3>
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Búsqueda */}
        <div className="lg:col-span-3">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Búsqueda
          </label>
          <input
            type="text"
            value={localFilters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            placeholder="Buscar en títulos y contenido..."
            className="input-field"
          />
        </div>

        {/* Fuente */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Globe className="w-4 h-4 inline mr-1" />
            Fuente
          </label>
          <select
            value={localFilters.source}
            onChange={(e) => handleFilterChange('source', e.target.value)}
            className="input-field"
          >
            <option value="">Todas las fuentes</option>
            {sources.filter(source => source.active).map(source => (
              <option key={source.id} value={source.name}>
                {source.name}
              </option>
            ))}
          </select>
        </div>

        {/* Categoría Temática */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Tag className="w-4 h-4 inline mr-1" />
            Categoría
          </label>
          <select
            value={localFilters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="input-field"
          >
            <option value="">Todas las categorías</option>
            {thematicCategories.map(category => (
              <option key={category.id} value={category.name}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Sentimiento */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Sentimiento
          </label>
          <select
            value={localFilters.sentiment}
            onChange={(e) => handleFilterChange('sentiment', e.target.value)}
            className="input-field"
          >
            <option value="">Todos los sentimientos</option>
            {sentimentOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Fecha Desde */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Calendar className="w-4 h-4 inline mr-1" />
            Desde
          </label>
          <input
            type="date"
            value={localFilters.dateFrom}
            onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
            className="input-field"
          />
        </div>

        {/* Fecha Hasta */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Calendar className="w-4 h-4 inline mr-1" />
            Hasta
          </label>
          <input
            type="date"
            value={localFilters.dateTo}
            onChange={(e) => handleFilterChange('dateTo', e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      {/* Filtros Activos */}
      {hasActiveFilters && (
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Filtros activos:
          </h4>
          <div className="flex flex-wrap gap-2">
            {localFilters.search && (
              <span className="badge badge-neutral">
                Búsqueda: "{localFilters.search}"
                <button
                  onClick={() => handleFilterChange('search', '')}
                  className="ml-2 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {localFilters.source && (
              <span className="badge badge-neutral">
                Fuente: {localFilters.source}
                <button
                  onClick={() => handleFilterChange('source', '')}
                  className="ml-2 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {localFilters.category && (
              <span className="badge badge-neutral">
                Categoría: {localFilters.category}
                <button
                  onClick={() => handleFilterChange('category', '')}
                  className="ml-2 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {localFilters.sentiment && (
              <span className="badge badge-neutral">
                Sentimiento: {localFilters.sentiment}
                <button
                  onClick={() => handleFilterChange('sentiment', '')}
                  className="ml-2 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {localFilters.dateFrom && (
              <span className="badge badge-neutral">
                Desde: {localFilters.dateFrom}
                <button
                  onClick={() => handleFilterChange('dateFrom', '')}
                  className="ml-2 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {localFilters.dateTo && (
              <span className="badge badge-neutral">
                Hasta: {localFilters.dateTo}
                <button
                  onClick={() => handleFilterChange('dateTo', '')}
                  className="ml-2 hover:text-red-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        </div>
      )}
    </motion.div>
  )
}
