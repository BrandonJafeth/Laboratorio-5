// ChatSecurity - Módulo de seguridad para chat con soporte multimedia
class ChatSecurity {
    constructor() {
        // Dominios permitidos para imágenes
        this.allowedImageDomains = [
            'imgur.com', 'i.imgur.com',
            'media.giphy.com', 'i.giphy.com',
            'unsplash.com', 'images.unsplash.com',
            'pixabay.com', 'cdn.pixabay.com'
        ];
        
        // Dominios permitidos para videos
        this.allowedVideoDomains = [
            'youtube.com', 'www.youtube.com', 'youtu.be',
            'vimeo.com', 'player.vimeo.com'
        ];
        
        // MIME types permitidos
        this.allowedImageMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        this.allowedVideoMimes = ['video/mp4', 'video/webm', 'video/ogg'];
        
        // Extensiones de archivo válidas
        this.imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
        this.videoExtensions = ['.mp4', '.webm', '.ogg', '.avi', '.mov'];
    }
    
    // Detectar URLs en un mensaje
    detectUrls(text) {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        return text.match(urlRegex) || [];
    }
    
    // Validar si una URL es segura y determinar el tipo de media
    validateUrl(url, user = 'anonymous') {
        try {
            const urlObj = new URL(url);
            const hostname = urlObj.hostname.toLowerCase();
            const pathname = urlObj.pathname.toLowerCase();
            
            // Verificar protocolo
            if (!['http:', 'https:'].includes(urlObj.protocol)) {
                return { valid: false, error: 'Protocolo no permitido', mediaType: null };
            }
            
            // Detectar tipo de media por extensión
            const isImage = this.imageExtensions.some(ext => pathname.endsWith(ext));
            const isVideo = this.videoExtensions.some(ext => pathname.endsWith(ext));
            
            // Detectar YouTube
            const isYouTube = this.isYouTubeUrl(url);
            
            // Validar dominio para imágenes
            if (isImage) {
                const domainAllowed = this.allowedImageDomains.some(domain => 
                    hostname === domain || hostname.endsWith('.' + domain)
                );
                if (!domainAllowed) {
                    return { valid: false, error: 'Dominio no permitido para imágenes', mediaType: null };
                }
                return { valid: true, mediaType: 'image', url: url };
            }
            
            // Validar dominio para videos o YouTube
            if (isVideo || isYouTube) {
                if (isYouTube) {
                    // Convertir URL de YouTube a embed
                    const embedUrl = this.getYouTubeEmbedUrl(url);
                    return { valid: true, mediaType: 'video', url: embedUrl };
                }
                
                const domainAllowed = this.allowedVideoDomains.some(domain => 
                    hostname === domain || hostname.endsWith('.' + domain)
                );
                if (!domainAllowed) {
                    return { valid: false, error: 'Dominio no permitido para videos', mediaType: null };
                }
                return { valid: true, mediaType: 'video', url: url };
            }
            
            return { valid: false, error: 'Tipo de archivo no reconocido', mediaType: null };
            
        } catch (error) {
            return { valid: false, error: 'URL malformada', mediaType: null };
        }
    }
    
    // Verificar si es una URL de YouTube
    isYouTubeUrl(url) {
        const youtubeRegex = /^(?:https?:\/\/)?(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))/i;
        return youtubeRegex.test(url);
    }
    
    // Obtener ID de video de YouTube
    getYouTubeVideoId(url) {
        // Para URLs como youtu.be/VIDEO_ID?si=...
        let match = url.match(/(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        if (match) return match[1];
        
        // Para URLs como youtube.com/watch?v=VIDEO_ID
        match = url.match(/(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/);
        if (match) return match[1];
        
        // Para URLs como youtube.com/embed/VIDEO_ID
        match = url.match(/(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
        if (match) return match[1];
        
        return null;
    }
    
    // Convertir URL de YouTube a URL de embed
    getYouTubeEmbedUrl(url) {
        const videoId = this.getYouTubeVideoId(url);
        if (videoId) {
            return `https://www.youtube.com/embed/${videoId}`;
        }
        return url;
    }
    
    // Sanitizar texto para prevenir XSS
    sanitizeText(text) {
        if (typeof text !== 'string') return '';
        
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .replace(/\//g, '&#x2F;');
    }
    
    // Log de eventos de seguridad
    logSecurityEvent(event, data) {
        const timestamp = new Date().toISOString();
        console.log(`[SECURITY] ${timestamp} - ${event}:`, data);
    }
}

// Exportar para Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChatSecurity;
}

// Hacer disponible globalmente para el navegador
if (typeof window !== 'undefined') {
    window.ChatSecurity = ChatSecurity;
}