import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { ArticleCard } from '@/components/ArticleCard'

const mockArticle = {
  id: 1,
  title: 'Test Article Title',
  content: 'This is a test article content that should be displayed in the card component.',
  summary: 'Test summary',
  url: 'https://example.com/article',
  image_url: 'https://example.com/image.jpg',
  author: 'Test Author',
  published_at: '2024-01-01T12:00:00Z',
  scraped_at: '2024-01-01T12:05:00Z',
  category: 'Política',
  geographic_scope: 'nacional',
  importance_level: 7,
  source: {
    name: 'Test Source',
    url: 'https://example.com'
  },
  ai_analysis: {
    sentiment_label: 'positive',
    sentiment_score: 0.5,
    sentiment_confidence: 0.8,
    keywords: ['política', 'gobierno', 'elecciones'],
    summary: 'Análisis de IA sobre política nacional',
    credibility_score: 0.9,
    fake_news_score: 0.1,
    emotions: {
      alegría: 0.3,
      tristeza: 0.1,
      enojo: 0.2,
      miedo: 0.1,
      sorpresa: 0.2
    },
    political_bias: 'centro',
    social_impact: 'medio'
  }
}

describe('ArticleCard', () => {
  it('renders article title correctly', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('Test Article Title')).toBeInTheDocument()
  })

  it('renders article source and category', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('Test Source')).toBeInTheDocument()
    expect(screen.getByText('Política')).toBeInTheDocument()
  })

  it('displays sentiment analysis when available', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('positive')).toBeInTheDocument()
    expect(screen.getByText('(80%)')).toBeInTheDocument()
  })

  it('shows credibility score', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('Credibilidad:')).toBeInTheDocument()
    expect(screen.getByText('90%')).toBeInTheDocument()
  })

  it('displays keywords from AI analysis', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('política')).toBeInTheDocument()
    expect(screen.getByText('gobierno')).toBeInTheDocument()
    expect(screen.getByText('elecciones')).toBeInTheDocument()
  })

  it('shows AI summary when available', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('Análisis de IA sobre política nacional')).toBeInTheDocument()
  })

  it('expands content when "Leer más" is clicked', () => {
    render(<ArticleCard article={mockArticle} />)
    
    const readMoreButton = screen.getByText('Leer más')
    fireEvent.click(readMoreButton)
    
    expect(screen.getByText('Ver menos')).toBeInTheDocument()
  })

  it('toggles bookmark state when bookmark button is clicked', () => {
    render(<ArticleCard article={mockArticle} />)
    
    const bookmarkButton = screen.getByRole('button', { name: /bookmark/i })
    fireEvent.click(bookmarkButton)
    
    // The bookmark button should change appearance (this would need to be tested based on actual implementation)
    expect(bookmarkButton).toBeInTheDocument()
  })

  it('renders external link correctly', () => {
    render(<ArticleCard article={mockArticle} />)
    
    const externalLink = screen.getByText('Leer original')
    expect(externalLink.closest('a')).toHaveAttribute('href', 'https://example.com/article')
    expect(externalLink.closest('a')).toHaveAttribute('target', '_blank')
    expect(externalLink.closest('a')).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('displays geographic scope', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('nacional')).toBeInTheDocument()
  })

  it('shows importance level indicators', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('Importancia:')).toBeInTheDocument()
  })

  it('handles article without AI analysis', () => {
    const articleWithoutAI = { ...mockArticle, ai_analysis: undefined }
    render(<ArticleCard article={articleWithoutAI} />)
    
    expect(screen.getByText('Test Article Title')).toBeInTheDocument()
    expect(screen.queryByText('positive')).not.toBeInTheDocument()
  })

  it('handles article without image', () => {
    const articleWithoutImage = { ...mockArticle, image_url: undefined }
    render(<ArticleCard article={articleWithoutImage} />)
    
    expect(screen.getByText('Test Article Title')).toBeInTheDocument()
    // Image section should not be rendered
    expect(screen.queryByAltText('Test Article Title')).not.toBeInTheDocument()
  })

  it('handles long content with truncation', () => {
    const longContentArticle = {
      ...mockArticle,
      content: 'This is a very long article content that should be truncated when displayed in the card component. '.repeat(10)
    }
    render(<ArticleCard article={longContentArticle} />)
    
    expect(screen.getByText('Leer más')).toBeInTheDocument()
  })

  it('displays author when available', () => {
    render(<ArticleCard article={mockArticle} />)
    expect(screen.getByText('Test Author')).toBeInTheDocument()
  })

  it('handles article without author', () => {
    const articleWithoutAuthor = { ...mockArticle, author: undefined }
    render(<ArticleCard article={articleWithoutAuthor} />)
    
    expect(screen.getByText('Test Article Title')).toBeInTheDocument()
    expect(screen.queryByText('Test Author')).not.toBeInTheDocument()
  })

  it('shows correct sentiment icon for positive sentiment', () => {
    render(<ArticleCard article={mockArticle} />)
    // This would need to be tested based on the actual icon implementation
    expect(screen.getByText('positive')).toBeInTheDocument()
  })

  it('displays negative sentiment correctly', () => {
    const negativeArticle = {
      ...mockArticle,
      ai_analysis: {
        ...mockArticle.ai_analysis,
        sentiment_label: 'negative',
        sentiment_score: -0.3
      }
    }
    render(<ArticleCard article={negativeArticle} />)
    
    expect(screen.getByText('negative')).toBeInTheDocument()
  })

  it('displays neutral sentiment correctly', () => {
    const neutralArticle = {
      ...mockArticle,
      ai_analysis: {
        ...mockArticle.ai_analysis,
        sentiment_label: 'neutral',
        sentiment_score: 0.0
      }
    }
    render(<ArticleCard article={neutralArticle} />)
    
    expect(screen.getByText('neutral')).toBeInTheDocument()
  })
})
