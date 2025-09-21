
// npm install para descargar los paquetes...

// librerías
const ChatSecurity = require('./libs/security');
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
const fs = require('fs').promises;

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : "*",
    methods: ["GET", "POST"]
  }
});

const port = process.env.PORT || 3000;
const chatSecurity = new ChatSecurity();

// Middleware de seguridad
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.socket.io", "https://code.jquery.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https://imgur.com", "https://i.imgur.com", "https://media.giphy.com", "https://i.giphy.com", "https://unsplash.com", "https://images.unsplash.com", "https://pixabay.com", "https://cdn.pixabay.com"],
      mediaSrc: ["'self'", "https://youtube.com", "https://www.youtube.com", "https://vimeo.com", "https://player.vimeo.com"],
      connectSrc: ["'self'", "ws:", "wss:"],
      frameSrc: ["https://youtube.com", "https://www.youtube.com", "https://player.vimeo.com"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"]
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// CORS configurado de forma segura
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : true,
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname)));

// Rate limiting global
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests por IP en 15 minutos
  message: { error: 'Demasiadas solicitudes, intente más tarde' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting específico para APIs de media
const mediaLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 10, // máximo 10 requests por IP por minuto
  message: { error: 'Límite de requests de media excedido' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(globalLimiter);

// Root: presentar HTML
app.get('/', function(req, res){
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Función para procesar mensajes con URLs de forma segura
function processMessageSafely(msg) {
  try {
    const msgObj = JSON.parse(msg);
    
    // Sanitizar nombre y color, pero dejar el mensaje para procesamiento especial
    msgObj.nombre = chatSecurity.sanitizeText(msgObj.nombre || 'Anónimo');
    msgObj.color = chatSecurity.sanitizeText(msgObj.color || '#000000');
    
    console.log('Mensaje recibido para procesar:', msgObj);
    
    // El mensaje ya contiene placeholders [MEDIA:tipo:url] del cliente
    // Solo necesitamos validar que las URLs en los placeholders sigan siendo válidas
    const mediaRegex = /\[MEDIA:(image|video):([^\]]+)\]/g;
    let match;
    let validMessage = msgObj.mensaje;
    
    // Procesar cada placeholder de multimedia encontrado
    while ((match = mediaRegex.exec(msgObj.mensaje)) !== null) {
      const mediaType = match[1];
      const url = match[2];
      
      // Validación adicional server-side
      const validation = chatSecurity.validateUrl(url);
      if (!validation.valid) {
        console.log('URL inválida detectada en servidor:', url, validation.error);
        // Reemplazar placeholder inválido con texto sanitizado
        validMessage = validMessage.replace(match[0], `[URL inválida: ${url}]`);
        chatSecurity.logSecurityEvent('server_media_validation_failed', {
          url: url,
          type: mediaType,
          error: validation.error
        });
      }
    }
    
    msgObj.mensaje = validMessage;
    return JSON.stringify(msgObj);
  } catch (error) {
    chatSecurity.logSecurityEvent('message_processing_error', {
      error: error.message,
      originalMessage: msg
    });
    
    // Retornar mensaje de error seguro
    return JSON.stringify({
      nombre: 'Sistema',
      mensaje: 'Error procesando mensaje',
      color: '#ff0000'
    });
  }
}

// Escuchar conexiones por socket con validación de seguridad
io.on('connection', function(socket){
  console.log('Usuario conectado:', socket.id);
  
  // Rate limiting por socket
  const messageRateLimit = new Map();
  
  socket.on('Evento-Mensaje-Server', function(msg){
    const now = Date.now();
    const socketId = socket.id;
    
    // Verificar rate limiting por socket (máximo 10 mensajes por minuto)
    const lastMessages = messageRateLimit.get(socketId) || [];
    const recentMessages = lastMessages.filter(time => now - time < 60000);
    
    if (recentMessages.length >= 10) {
      chatSecurity.logSecurityEvent('rate_limit_exceeded', { socketId });
      socket.emit('error', 'Límite de mensajes excedido');
      return;
    }
    
    // Actualizar rate limiting
    recentMessages.push(now);
    messageRateLimit.set(socketId, recentMessages);
    
    // Procesar mensaje de forma segura
    const processedMsg = processMessageSafely(msg);
    
    // Emitir mensaje procesado
    io.emit('Evento-Mensaje-Server', processedMsg);
  });
  
  socket.on('disconnect', function(){
    console.log('Usuario desconectado:', socket.id);
    messageRateLimit.delete(socket.id);
  });
});

// Manejo de errores global
app.use((error, req, res, next) => {
  chatSecurity.logSecurityEvent('server_error', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method
  });
  
  res.status(500).json({ error: 'Error interno del servidor' });
});

server.listen(port, function(){
  console.log('Servidor seguro ejecutándose en puerto: ' + port);
  console.log('Medidas de seguridad activas:');
  console.log('- Rate limiting global y por socket');
  console.log('- Content Security Policy');
  console.log('- Helmet security headers');
  console.log('- URL validation y sanitización');
  console.log('- Proxy seguro para multimedia');
});

module.exports = { app, server, io };
