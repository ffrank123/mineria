"""
Sistema de Análisis de IA para Noticias
Integración con ChatGPT API y análisis local
"""

import os
import json
import logging
import openai
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
import textblob
from textblob import TextBlob
import spacy
from langdetect import detect
import re

from database import db
from models import Article, AIAnalysis, Source

logger = logging.getLogger(__name__)

class AIAnalyzer:
    """Clase principal para análisis de IA de noticias"""
    
    def __init__(self):
        # Configurar OpenAI
        openai.api_key = os.getenv('OPENAI_API_KEY')
        self.client = openai.OpenAI(api_key=openai.api_key)
        
        # Cargar modelo de spaCy para español
        try:
            self.nlp = spacy.load("es_core_news_sm")
        except OSError:
            logger.warning("Modelo spaCy en español no encontrado. Instalando...")
            os.system("python -m spacy download es_core_news_sm")
            self.nlp = spacy.load("es_core_news_sm")
        
        # Prompts especializados
        self.prompts = {
            'classification': """
            Analiza el siguiente artículo de noticias y clasifícalo con máxima precisión.
            
            Título: {title}
            Contenido: {content}
            Fuente: {source}
            
            Retorna ÚNICAMENTE un JSON válido con la siguiente estructura:
            {{
                "geographic_scope": "internacional|nacional|regional|local",
                "thematic_category": "Política|Deportes|Espectáculos|Arte y Cultura|Tecnología|Ciencia|Economía|Salud|Medio Ambiente|Educación|Crimen|Sociedad",
                "sentiment": {{
                    "score": -1.0 a 1.0,
                    "confidence": 0.0 a 1.0,
                    "label": "positive|negative|neutral"
                }},
                "importance_level": 1 a 10,
                "credibility_score": 0.0 a 1.0,
                "keywords": ["palabra1", "palabra2", "palabra3", "palabra4", "palabra5"],
                "summary": "Resumen en exactamente 2 líneas",
                "emotions": {{
                    "alegría": 0.0 a 1.0,
                    "tristeza": 0.0 a 1.0,
                    "enojo": 0.0 a 1.0,
                    "miedo": 0.0 a 1.0,
                    "sorpresa": 0.0 a 1.0
                }},
                "political_bias": {{
                    "lean": "izquierda|derecha|centro|neutral",
                    "confidence": 0.0 a 1.0
                }},
                "social_impact": {{
                    "level": "bajo|medio|alto",
                    "reasons": ["razón1", "razón2", "razón3"]
                }},
                "fake_news_score": 0.0 a 1.0
            }}
            """,
            
            'trend_analysis': """
            Analiza las siguientes noticias para detectar tendencias emergentes y patrones:
            
            {articles_batch}
            
            Retorna ÚNICAMENTE un JSON válido con:
            {{
                "emerging_topics": [
                    {{
                        "topic": "tema emergente",
                        "frequency": número,
                        "growth_rate": porcentaje,
                        "articles": ["url1", "url2"]
                    }}
                ],
                "correlations": [
                    {{
                        "event_a": "evento A",
                        "event_b": "evento B",
                        "correlation_strength": 0.0 a 1.0,
                        "description": "explicación de la correlación"
                    }}
                ],
                "predictions": [
                    {{
                        "prediction": "predicción basada en tendencias",
                        "confidence": 0.0 a 1.0,
                        "timeframe": "corto|medio|largo plazo"
                    }}
                ],
                "social_impact_forecast": {{
                    "high_impact_events": ["evento1", "evento2"],
                    "potential_consequences": ["consecuencia1", "consecuencia2"]
                }}
            }}
            """,
            
            'fake_news_detection': """
            Evalúa la credibilidad y veracidad de este artículo de noticias:
            
            Título: {title}
            Contenido: {content}
            Fuente: {source}
            
            Analiza los siguientes aspectos:
            - Consistencia factual
            - Calidad de las fuentes citadas
            - Sesgos evidentes
            - Indicadores de desinformación
            - Estructura y redacción profesional
            
            Retorna ÚNICAMENTE un JSON válido con:
            {{
                "credibility_score": 0.0 a 1.0,
                "fake_news_probability": 0.0 a 1.0,
                "red_flags": [
                    "señal de alerta 1",
                    "señal de alerta 2"
                ],
                "source_reliability": "alta|media|baja",
                "factual_consistency": "alta|media|baja",
                "bias_indicators": ["indicador1", "indicador2"],
                "verification_suggestions": [
                    "sugerencia de verificación 1",
                    "sugerencia de verificación 2"
                ]
            }}
            """
        }
    
    def analyze_article(self, article: Article) -> Optional[AIAnalysis]:
        """Analizar un artículo completo con IA"""
        try:
            logger.info(f"Analizando artículo: {article.title[:50]}...")
            
            # Verificar si ya existe análisis
            existing_analysis = AIAnalysis.query.filter_by(article_id=article.id).first()
            if existing_analysis:
                logger.info(f"Análisis ya existe para artículo {article.id}")
                return existing_analysis
            
            # Análisis básico con TextBlob
            basic_analysis = self._basic_text_analysis(article)
            
            # Análisis avanzado con ChatGPT
            ai_analysis = self._chatgpt_analysis(article)
            
            if not ai_analysis:
                logger.warning(f"No se pudo obtener análisis de ChatGPT para artículo {article.id}")
                return None
            
            # Combinar análisis básico y avanzado
            combined_analysis = self._combine_analyses(basic_analysis, ai_analysis)
            
            # Crear registro en base de datos
            analysis = AIAnalysis(
                article_id=article.id,
                sentiment_score=combined_analysis.get('sentiment', {}).get('score'),
                sentiment_label=combined_analysis.get('sentiment', {}).get('label'),
                sentiment_confidence=combined_analysis.get('sentiment', {}).get('confidence'),
                thematic_category=combined_analysis.get('thematic_category'),
                geographic_scope=combined_analysis.get('geographic_scope'),
                keywords=combined_analysis.get('keywords', []),
                summary=combined_analysis.get('summary'),
                credibility_score=combined_analysis.get('credibility_score'),
                fake_news_score=combined_analysis.get('fake_news_score'),
                emotions=combined_analysis.get('emotions', {}),
                political_bias=combined_analysis.get('political_bias', {}).get('lean'),
                political_confidence=combined_analysis.get('political_bias', {}).get('confidence'),
                social_impact=combined_analysis.get('social_impact', {}).get('level'),
                social_impact_reasons=combined_analysis.get('social_impact', {}).get('reasons', [])
            )
            
            db.session.add(analysis)
            db.session.commit()
            
            logger.info(f"Análisis completado para artículo {article.id}")
            return analysis
            
        except Exception as e:
            logger.error(f"Error analizando artículo {article.id}: {str(e)}")
            db.session.rollback()
            return None
    
    def _basic_text_analysis(self, article: Article) -> Dict:
        """Análisis básico usando TextBlob y spaCy"""
        try:
            # Detectar idioma
            try:
                language = detect(article.content[:1000])
            except:
                language = 'es'  # Default
            
            # Análisis de sentimientos con TextBlob
            blob = TextBlob(article.content)
            sentiment_score = blob.sentiment.polarity
            sentiment_subjectivity = blob.sentiment.subjectivity
            
            # Clasificar sentimiento
            if sentiment_score > 0.1:
                sentiment_label = 'positive'
            elif sentiment_score < -0.1:
                sentiment_label = 'negative'
            else:
                sentiment_label = 'neutral'
            
            # Análisis con spaCy
            doc = self.nlp(article.content[:1000])  # Limitar para rendimiento
            
            # Extraer entidades nombradas
            entities = [ent.text for ent in doc.ents if ent.label_ in ['PER', 'ORG', 'LOC', 'MISC']]
            
            # Extraer palabras clave (nombres y adjetivos)
            keywords = [token.lemma_ for token in doc if token.pos_ in ['NOUN', 'ADJ'] and not token.is_stop and len(token.text) > 3]
            keywords = list(set(keywords))[:10]  # Top 10
            
            # Calcular métricas de texto
            word_count = len(article.content.split())
            avg_word_length = sum(len(word) for word in article.content.split()) / word_count if word_count > 0 else 0
            
            return {
                'language': language,
                'sentiment_score': sentiment_score,
                'sentiment_subjectivity': sentiment_subjectivity,
                'sentiment_label': sentiment_label,
                'entities': entities,
                'keywords': keywords,
                'word_count': word_count,
                'avg_word_length': avg_word_length,
                'readability_score': self._calculate_readability(article.content)
            }
            
        except Exception as e:
            logger.error(f"Error en análisis básico: {str(e)}")
            return {}
    
    def _chatgpt_analysis(self, article: Article) -> Optional[Dict]:
        """Análisis avanzado usando ChatGPT API"""
        try:
            # Preparar prompt
            prompt = self.prompts['classification'].format(
                title=article.title,
                content=article.content[:3000],  # Limitar contenido
                source=article.source.name if article.source else 'Unknown'
            )
            
            # Llamar a ChatGPT
            response = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "Eres un experto analista de noticias. Analiza artículos con precisión y retorna únicamente JSON válido."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=1000,
                temperature=0.3
            )
            
            # Parsear respuesta JSON
            response_text = response.choices[0].message.content.strip()
            
            # Limpiar respuesta (remover markdown si existe)
            if response_text.startswith('```json'):
                response_text = response_text[7:-3]
            elif response_text.startswith('```'):
                response_text = response_text[3:-3]
            
            analysis = json.loads(response_text)
            return analysis
            
        except json.JSONDecodeError as e:
            logger.error(f"Error parseando JSON de ChatGPT: {str(e)}")
            logger.error(f"Respuesta recibida: {response_text}")
            return None
        except Exception as e:
            logger.error(f"Error llamando a ChatGPT: {str(e)}")
            return None
    
    def _combine_analyses(self, basic: Dict, ai: Dict) -> Dict:
        """Combinar análisis básico y de IA"""
        combined = ai.copy()  # Empezar con análisis de IA
        
        # Mejorar sentimiento con análisis básico si es necesario
        if 'sentiment' in basic and 'sentiment' in ai:
            # Promedio ponderado (70% IA, 30% básico)
            ai_score = ai['sentiment'].get('score', 0)
            basic_score = basic.get('sentiment_score', 0)
            combined_score = (ai_score * 0.7) + (basic_score * 0.3)
            
            combined['sentiment']['score'] = combined_score
            
            # Actualizar label basado en score combinado
            if combined_score > 0.1:
                combined['sentiment']['label'] = 'positive'
            elif combined_score < -0.1:
                combined['sentiment']['label'] = 'negative'
            else:
                combined['sentiment']['label'] = 'neutral'
        
        # Agregar keywords del análisis básico si faltan
        if 'keywords' in basic and len(basic['keywords']) > 0:
            ai_keywords = ai.get('keywords', [])
            combined_keywords = list(set(ai_keywords + basic['keywords'][:5]))
            combined['keywords'] = combined_keywords[:10]
        
        return combined
    
    def _calculate_readability(self, text: str) -> float:
        """Calcular score de legibilidad (simplificado)"""
        try:
            sentences = len(re.split(r'[.!?]+', text))
            words = len(text.split())
            syllables = sum(self._count_syllables(word) for word in text.split())
            
            if sentences == 0 or words == 0:
                return 0
            
            # Fórmula simplificada de legibilidad
            avg_sentence_length = words / sentences
            avg_syllables_per_word = syllables / words
            
            readability = 206.835 - (1.015 * avg_sentence_length) - (84.6 * avg_syllables_per_word)
            return max(0, min(100, readability))
            
        except:
            return 50  # Valor por defecto
    
    def _count_syllables(self, word: str) -> int:
        """Contar sílabas en una palabra (aproximado)"""
        word = word.lower()
        vowels = 'aeiouáéíóú'
        syllable_count = 0
        prev_was_vowel = False
        
        for char in word:
            if char in vowels:
                if not prev_was_vowel:
                    syllable_count += 1
                prev_was_vowel = True
            else:
                prev_was_vowel = False
        
        # Ajuste para palabras sin vocales
        if syllable_count == 0:
            syllable_count = 1
            
        return syllable_count
    
    def get_trend_analysis(self, days: int = 7) -> Dict:
        """Análisis de tendencias en un período"""
        try:
            # Obtener artículos del período
            start_date = datetime.utcnow() - timedelta(days=days)
            articles = Article.query.filter(
                Article.scraped_at >= start_date
            ).order_by(Article.scraped_at.desc()).limit(100).all()
            
            if not articles:
                return {'error': 'No hay artículos suficientes para análisis'}
            
            # Preparar batch de artículos para ChatGPT
            articles_batch = []
            for article in articles:
                articles_batch.append({
                    'title': article.title,
                    'content': article.content[:500],
                    'source': article.source.name if article.source else 'Unknown',
                    'published_at': article.published_at.isoformat() if article.published_at else None
                })
            
            # Llamar a ChatGPT para análisis de tendencias
            prompt = self.prompts['trend_analysis'].format(
                articles_batch=json.dumps(articles_batch, ensure_ascii=False)
            )
            
            response = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "Eres un experto analista de tendencias de noticias. Identifica patrones y tendencias emergentes."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=1500,
                temperature=0.4
            )
            
            response_text = response.choices[0].message.content.strip()
            
            # Limpiar respuesta
            if response_text.startswith('```json'):
                response_text = response_text[7:-3]
            elif response_text.startswith('```'):
                response_text = response_text[3:-3]
            
            trends = json.loads(response_text)
            
            # Agregar estadísticas adicionales
            trends['period'] = f"{days} días"
            trends['articles_analyzed'] = len(articles)
            trends['analysis_date'] = datetime.utcnow().isoformat()
            
            return trends
            
        except Exception as e:
            logger.error(f"Error en análisis de tendencias: {str(e)}")
            return {'error': 'Error en análisis de tendencias'}
    
    def get_sentiment_analysis(self, days: int = 7) -> Dict:
        """Análisis de sentimientos agregado"""
        try:
            start_date = datetime.utcnow() - timedelta(days=days)
            
            # Obtener análisis de sentimientos
            analyses = db.session.query(AIAnalysis).join(Article).filter(
                Article.scraped_at >= start_date,
                AIAnalysis.sentiment_score.isnot(None)
            ).all()
            
            if not analyses:
                return {'error': 'No hay análisis de sentimientos disponibles'}
            
            # Calcular estadísticas
            sentiment_scores = [a.sentiment_score for a in analyses]
            sentiment_labels = [a.sentiment_label for a in analyses]
            
            positive_count = sentiment_labels.count('positive')
            negative_count = sentiment_labels.count('negative')
            neutral_count = sentiment_labels.count('neutral')
            total_count = len(sentiment_labels)
            
            return {
                'period': f"{days} días",
                'total_articles': total_count,
                'average_sentiment': sum(sentiment_scores) / len(sentiment_scores),
                'sentiment_distribution': {
                    'positive': {
                        'count': positive_count,
                        'percentage': (positive_count / total_count) * 100
                    },
                    'negative': {
                        'count': negative_count,
                        'percentage': (negative_count / total_count) * 100
                    },
                    'neutral': {
                        'count': neutral_count,
                        'percentage': (neutral_count / total_count) * 100
                    }
                },
                'sentiment_by_source': self._get_sentiment_by_source(start_date),
                'sentiment_by_category': self._get_sentiment_by_category(start_date),
                'analysis_date': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error en análisis de sentimientos: {str(e)}")
            return {'error': 'Error en análisis de sentimientos'}
    
    def _get_sentiment_by_source(self, start_date: datetime) -> Dict:
        """Sentimiento por fuente"""
        try:
            results = db.session.query(
                Source.name,
                db.func.avg(AIAnalysis.sentiment_score).label('avg_sentiment'),
                db.func.count(AIAnalysis.id).label('article_count')
            ).join(Article).join(AIAnalysis).filter(
                Article.scraped_at >= start_date
            ).group_by(Source.name).all()
            
            return {
                source.name: {
                    'average_sentiment': float(avg_sentiment),
                    'article_count': article_count
                }
                for source, avg_sentiment, article_count in results
            }
        except:
            return {}
    
    def _get_sentiment_by_category(self, start_date: datetime) -> Dict:
        """Sentimiento por categoría"""
        try:
            results = db.session.query(
                AIAnalysis.thematic_category,
                db.func.avg(AIAnalysis.sentiment_score).label('avg_sentiment'),
                db.func.count(AIAnalysis.id).label('article_count')
            ).join(Article).filter(
                Article.scraped_at >= start_date,
                AIAnalysis.thematic_category.isnot(None)
            ).group_by(AIAnalysis.thematic_category).all()
            
            return {
                category: {
                    'average_sentiment': float(avg_sentiment),
                    'article_count': article_count
                }
                for category, avg_sentiment, article_count in results
            }
        except:
            return {}
    
    def analyze_batch(self, article_ids: List[int]) -> Dict:
        """Analizar un lote de artículos"""
        results = {
            'successful': 0,
            'failed': 0,
            'errors': []
        }
        
        for article_id in article_ids:
            try:
                article = Article.query.get(article_id)
                if article:
                    analysis = self.analyze_article(article)
                    if analysis:
                        results['successful'] += 1
                    else:
                        results['failed'] += 1
                        results['errors'].append(f"Error analizando artículo {article_id}")
                else:
                    results['failed'] += 1
                    results['errors'].append(f"Artículo {article_id} no encontrado")
            except Exception as e:
                results['failed'] += 1
                results['errors'].append(f"Error en artículo {article_id}: {str(e)}")
        
        return results
