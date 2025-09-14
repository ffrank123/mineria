'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Newspaper, 
  TrendingUp, 
  Clock, 
  Filter,
  Search,
  RefreshCw,
  Settings,
  BarChart3,
  Globe,
  Zap
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { endpoints } from '@/lib/api'
import { ArticleCard } from '@/components/ArticleCard'
import { StatsCard } from '@/components/StatsCard'
import { FilterPanel } from '@/components/FilterPanel'
import { ScrapingControl } from '@/components/ScrapingControl'
import { RealTimeUpdates } from '@/components/RealTimeUpdates'

export default function DashboardPage() {
  const [filters, setFilters] = useState({
    category: '',
    source: '',
    sentiment: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  })
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)

  // Fetch articles
  const { data: articlesData, isLoading: articlesLoading, refetch: refetchArticles } = useQuery({
    queryKey: ['articles', filters, page],
    queryFn: () => endpoints.getArticles({ ...filters, page, per_page: 20 }),
    keepPreviousData: true,
  })

  // Fetch sources
  const { data: sources } = useQuery({
    queryKey: ['sources'],
    queryFn: endpoints.getSources,
  })

  // Fetch categories
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: endpoints.getCategories,
  })

  // Fetch scraping status
  const { data: scrapingStatus } = useQuery({
    queryKey: ['scraping-status'],
    queryFn: endpoints.getScrapingStatus,
    refetchInterval: 5000,
  })

  // Fetch trends
  const { data: trends } = useQuery({
    queryKey: ['trends'],
    queryFn: () => endpoints.getTrends(7),
    refetchInterval: 60000,
  })

  const handleFilterChange = (newFilters: any) => {
    setFilters(newFilters)
    setPage(1)
  }

  const handleSearch = (searchTerm: string) => {
    setFilters(prev => ({ ...prev, search: searchTerm }))
    setPage(1)
  }

  const handleRefresh = () => {
    refetchArticles()
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <Newspaper className="w-8 h-8 text-primary-600" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Dashboard de Noticias
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="btn-secondary"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filtros
              </button>
              <button
                onClick={handleRefresh}
                className="btn-primary"
                disabled={articlesLoading}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${articlesLoading ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Stats Cards */}
            <div className="space-y-4">
              <StatsCard
                title="Total Artículos"
                value={articlesData?.total || 0}
                icon={<Newspaper className="w-5 h-5" />}
                color="blue"
              />
              <StatsCard
                title="Fuentes Activas"
                value={scrapingStatus?.total_jobs || 0}
                icon={<Globe className="w-5 h-5" />}
                color="green"
              />
              <StatsCard
                title="Última Actualización"
                value={scrapingStatus?.last_update ? new Date(scrapingStatus.last_update).toLocaleTimeString() : 'N/A'}
                icon={<Clock className="w-5 h-5" />}
                color="purple"
              />
            </div>

            {/* Scraping Control */}
            <ScrapingControl 
              sources={sources || []}
              status={scrapingStatus}
            />

            {/* Real-time Updates */}
            <RealTimeUpdates />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Filters Panel */}
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6"
              >
                <FilterPanel
                  filters={filters}
                  sources={sources || []}
                  categories={categories || []}
                  onFilterChange={handleFilterChange}
                  onSearch={handleSearch}
                />
              </motion.div>
            )}

            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Buscar artículos..."
                  value={filters.search}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Articles Grid */}
            <div className="space-y-6">
              {articlesLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="card p-6">
                      <div className="skeleton h-4 w-3/4 mb-4"></div>
                      <div className="skeleton h-3 w-full mb-2"></div>
                      <div className="skeleton h-3 w-2/3 mb-4"></div>
                      <div className="skeleton h-20 w-full"></div>
                    </div>
                  ))}
                </div>
              ) : articlesData?.articles?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {articlesData.articles.map((article: any, index: number) => (
                    <motion.div
                      key={article.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                    >
                      <ArticleCard article={article} />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Newspaper className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    No se encontraron artículos
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Intenta ajustar los filtros o espera a que se actualicen las noticias
                  </p>
                </div>
              )}

              {/* Pagination */}
              {articlesData?.pages > 1 && (
                <div className="flex justify-center space-x-2 mt-8">
                  <button
                    onClick={() => setPage(prev => Math.max(1, prev - 1))}
                    disabled={page === 1}
                    className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Anterior
                  </button>
                  <span className="flex items-center px-4 py-2 text-gray-700 dark:text-gray-300">
                    Página {page} de {articlesData.pages}
                  </span>
                  <button
                    onClick={() => setPage(prev => Math.min(articlesData.pages, prev + 1))}
                    disabled={page === articlesData.pages}
                    className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Siguiente
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
