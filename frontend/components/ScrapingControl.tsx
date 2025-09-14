'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Play, 
  Pause, 
  Settings, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  RefreshCw
} from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { endpoints } from '@/lib/api'
import toast from 'react-hot-toast'

interface ScrapingControlProps {
  sources: Array<{
    id: number
    name: string
    active: boolean
    scraping_interval: number
    last_scraped?: string
  }>
  status?: {
    scheduler_running: boolean
    active_jobs: number
    jobs_status: Record<string, any>
    total_jobs: number
  }
}

export function ScrapingControl({ sources, status }: ScrapingControlProps) {
  const [selectedSources, setSelectedSources] = useState<string[]>([])
  const queryClient = useQueryClient()

  const startScrapingMutation = useMutation({
    mutationFn: (sources: string[]) => endpoints.startScraping(sources),
    onSuccess: (data) => {
      toast.success('Scraping iniciado correctamente')
      queryClient.invalidateQueries({ queryKey: ['scraping-status'] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    },
    onError: (error: any) => {
      toast.error('Error iniciando scraping: ' + (error.response?.data?.error || error.message))
    }
  })

  const handleStartScraping = () => {
    const sourcesToScrape = selectedSources.length > 0 ? selectedSources : sources.filter(s => s.active).map(s => s.name)
    startScrapingMutation.mutate(sourcesToScrape)
  }

  const getJobStatus = (sourceName: string) => {
    const jobId = `scrape_${sourceName.toLowerCase()}`
    return status?.jobs_status?.[jobId] || { status: 'unknown' }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />
      case 'scheduled':
        return <Clock className="w-4 h-4 text-yellow-500" />
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'text-blue-600 bg-blue-100 dark:bg-blue-900/30'
      case 'completed':
        return 'text-green-600 bg-green-100 dark:bg-green-900/30'
      case 'error':
        return 'text-red-600 bg-red-100 dark:bg-red-900/30'
      case 'scheduled':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30'
      default:
        return 'text-gray-600 bg-gray-100 dark:bg-gray-900/30'
    }
  }

  const formatInterval = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
    return `${Math.floor(seconds / 3600)}h`
  }

  const formatLastScraped = (dateString?: string) => {
    if (!dateString) return 'Nunca'
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      
      if (diffMins < 1) return 'Ahora'
      if (diffMins < 60) return `${diffMins}m`
      if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`
      return `${Math.floor(diffMins / 1440)}d`
    } catch {
      return 'Desconocido'
    }
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Control de Scraping
        </h3>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${
            status?.scheduler_running ? 'bg-green-500' : 'bg-red-500'
          }`} />
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {status?.scheduler_running ? 'Activo' : 'Inactivo'}
          </span>
        </div>
      </div>

      {/* Start Scraping Button */}
      <div className="mb-6">
        <button
          onClick={handleStartScraping}
          disabled={startScrapingMutation.isPending}
          className="w-full btn-primary flex items-center justify-center"
        >
          {startScrapingMutation.isPending ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Play className="w-4 h-4 mr-2" />
          )}
          {startScrapingMutation.isPending ? 'Iniciando...' : 'Iniciar Scraping'}
        </button>
      </div>

      {/* Sources List */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Fuentes Configuradas
        </h4>
        
        {sources.map((source) => {
          const jobStatus = getJobStatus(source.name)
          
          return (
            <motion.div
              key={source.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
            >
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={selectedSources.includes(source.name)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedSources([...selectedSources, source.name])
                    } else {
                      setSelectedSources(selectedSources.filter(s => s !== source.name))
                    }
                  }}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {source.name}
                    </span>
                    {getStatusIcon(jobStatus.status)}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    Intervalo: {formatInterval(source.scraping_interval)} • 
                    Último: {formatLastScraped(source.last_scraped)}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(jobStatus.status)}`}>
                  {jobStatus.status}
                </span>
                {source.active ? (
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                ) : (
                  <div className="w-2 h-2 bg-gray-400 rounded-full" />
                )}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Stats */}
      {status && (
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600 dark:text-gray-400">Trabajos activos:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">
                {status.active_jobs}
              </span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-400">Total trabajos:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">
                {status.total_jobs}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
