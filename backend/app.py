"""
Sistema Avanzado de Web Scraping de Noticias con IA
Backend principal con Flask
"""

import os
import logging
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
from dotenv import load_dotenv

from database import init_db, db
from models import Article, Source, Category, AIAnalysis
from scraper import NewsScraper
from ai_analyzer import AIAnalyzer
from scheduler import ScrapingScheduler

# Cargar variables de entorno
load_dotenv()

# Configuración de logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('logs/app.log'),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger(__name__)

# Crear aplicación Flask
app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///news_scraper.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Inicializar extensiones
CORS(app, origins=["http://localhost:3000"])
socketio = SocketIO(app, cors_allowed_origins="*")

# Inicializar base de datos
init_db(app)

# Inicializar componentes
scraper = NewsScraper()
ai_analyzer = AIAnalyzer()
scheduler = ScrapingScheduler()

@app.route('/api/health', methods=['GET'])
def health_check():
    """Endpoint de salud del sistema"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'version': '1.0.0'
    })

@app.route('/api/articles', methods=['GET'])
def get_articles():
    """Obtener artículos con filtros"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        category = request.args.get('category')
        source = request.args.get('source')
        sentiment = request.args.get('sentiment')
        date_from = request.args.get('date_from')
        date_to = request.args.get('date_to')
        
        query = Article.query
        
        # Aplicar filtros
        if category:
            query = query.filter(Article.category == category)
        if source:
            query = query.filter(Article.source == source)
        if sentiment:
            query = query.join(AIAnalysis).filter(AIAnalysis.sentiment_label == sentiment)
        if date_from:
            query = query.filter(Article.published_at >= date_from)
        if date_to:
            query = query.filter(Article.published_at <= date_to)
        
        # Ordenar por fecha de publicación
        query = query.order_by(Article.published_at.desc())
        
        # Paginación
        articles = query.paginate(
            page=page, 
            per_page=per_page, 
            error_out=False
        )
        
        return jsonify({
            'articles': [article.to_dict() for article in articles.items],
            'total': articles.total,
            'pages': articles.pages,
            'current_page': page,
            'per_page': per_page
        })
        
    except Exception as e:
        logger.error(f"Error getting articles: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/articles/<int:article_id>', methods=['GET'])
def get_article(article_id):
    """Obtener un artículo específico con análisis de IA"""
    try:
        article = Article.query.get_or_404(article_id)
        ai_analysis = AIAnalysis.query.filter_by(article_id=article_id).first()
        
        result = article.to_dict()
        if ai_analysis:
            result['ai_analysis'] = ai_analysis.to_dict()
            
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Error getting article {article_id}: {str(e)}")
        return jsonify({'error': 'Article not found'}), 404

@app.route('/api/sources', methods=['GET'])
def get_sources():
    """Obtener fuentes de noticias configuradas"""
    try:
        sources = Source.query.all()
        return jsonify([source.to_dict() for source in sources])
        
    except Exception as e:
        logger.error(f"Error getting sources: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/categories', methods=['GET'])
def get_categories():
    """Obtener categorías disponibles"""
    try:
        categories = Category.query.all()
        return jsonify([category.to_dict() for category in categories])
        
    except Exception as e:
        logger.error(f"Error getting categories: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/scraping/start', methods=['POST'])
def start_scraping():
    """Iniciar scraping manual"""
    try:
        data = request.get_json()
        sources = data.get('sources', [])
        
        # Ejecutar scraping en background
        scraper.scrape_sources(sources)
        
        return jsonify({
            'message': 'Scraping started successfully',
            'sources': sources
        })
        
    except Exception as e:
        logger.error(f"Error starting scraping: {str(e)}")
        return jsonify({'error': 'Failed to start scraping'}), 500

@app.route('/api/scraping/status', methods=['GET'])
def get_scraping_status():
    """Obtener estado del scraping"""
    try:
        status = scheduler.get_status()
        return jsonify(status)
        
    except Exception as e:
        logger.error(f"Error getting scraping status: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/analytics/trends', methods=['GET'])
def get_trends():
    """Obtener análisis de tendencias"""
    try:
        days = request.args.get('days', 7, type=int)
        trends = ai_analyzer.get_trend_analysis(days)
        return jsonify(trends)
        
    except Exception as e:
        logger.error(f"Error getting trends: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/analytics/sentiment', methods=['GET'])
def get_sentiment_analysis():
    """Obtener análisis de sentimientos agregado"""
    try:
        days = request.args.get('days', 7, type=int)
        sentiment_data = ai_analyzer.get_sentiment_analysis(days)
        return jsonify(sentiment_data)
        
    except Exception as e:
        logger.error(f"Error getting sentiment analysis: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500

# WebSocket events
@socketio.on('connect')
def handle_connect():
    """Manejar conexión WebSocket"""
    logger.info('Client connected')
    emit('status', {'message': 'Connected to news scraper'})

@socketio.on('disconnect')
def handle_disconnect():
    """Manejar desconexión WebSocket"""
    logger.info('Client disconnected')

@socketio.on('subscribe_to_updates')
def handle_subscribe():
    """Suscribir cliente a actualizaciones en tiempo real"""
    logger.info('Client subscribed to updates')
    emit('subscribed', {'message': 'Subscribed to real-time updates'})

def broadcast_new_article(article_data):
    """Emitir nuevo artículo a todos los clientes conectados"""
    socketio.emit('new_article', article_data)

def broadcast_scraping_status(status):
    """Emitir estado del scraping"""
    socketio.emit('scraping_status', status)

if __name__ == '__main__':
    # Crear directorio de logs si no existe
    os.makedirs('logs', exist_ok=True)
    
    # Iniciar scheduler
    scheduler.start()
    
    # Ejecutar aplicación
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)
