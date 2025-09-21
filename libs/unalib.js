// modulo de ejemplo.

module.exports = {


    // logica que valida si un telefono esta correcto...
    is_valid_phone: function (phone) {
      // inicializacion lazy
      var isValid = false;
      // expresion regular copiada de StackOverflow
      var re = /^[+]*[(]{0,1}[0-9]{1,4}[)]{0,1}[-\s\./0-9]*$/i;
  
      // validacion Regex
      try {
        isValid = re.test(phone);
      } catch (e) {
        console.log(e);
      } finally {
          return isValid;
      }
      // fin del try-catch block
    },
  
    // Función para sanitizar texto y prevenir XSS
    sanitizeText: function(text) {
      if (typeof text !== 'string') return '';
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
    },

    // Validar URL de imagen con extensiones válidas
    is_valid_url_image: function (url) {
      try {
        // Expresión regular para URLs de imagen con extensiones válidas
        var imageRegex = /^https?:\/\/[^\s\/$.?#].[^\s]*\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i;
        return imageRegex.test(url);
      } catch (e) {
        return false;
      }
    },

    // Validar URL de YouTube
    is_valid_yt_video: function (url) {
      try {
        var youtubeRegex = /^(?:https?:\/\/)?(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))/i;
        return youtubeRegex.test(url);
      } catch (e) {
        return false;
      }
    },
  
    getYTVideoId: function(url){
      try {
        // Para URLs como youtu.be/VIDEO_ID
        var match = url.match(/(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        if (match) return match[1];
        
        // Para URLs como youtube.com/watch?v=VIDEO_ID
        match = url.match(/(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/);
        if (match) return match[1];
        
        return null;
      } catch (e) {
        return null;
      }
    },
  
    getEmbeddedCode: function (url){
      var id = this.getYTVideoId(url);
      if (!id) return this.sanitizeText(url); // Si no es válido, devolver URL sanitizada
      var code = '<iframe width="560" height="315" src="https://www.youtube.com/embed/'+id+ '" frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
      return code;
    },

    getImageTag: function(url){
      var tag = '<img src="'+this.sanitizeText(url)+'" style="max-height: 400px;max-width: 400px;" alt="Imagen compartida">';
      return tag;
    },
  
    validateMessage: function(msg){
      // Validar entrada
      if (!msg || typeof msg !== 'string') {
        return JSON.stringify({ mensaje: '' });
      }

      try {
        var obj = JSON.parse(msg);
        
        // Sanitizar nombre y color
        if (obj.nombre) {
          obj.nombre = this.sanitizeText(obj.nombre);
        }
        if (obj.color) {
          obj.color = this.sanitizeText(obj.color);
        }
        
        // Verificar si el mensaje es una URL válida
        if (obj.mensaje && typeof obj.mensaje === 'string') {
          var mensaje = obj.mensaje.trim();
          
          // Detectar y validar URLs
          if (this.is_valid_url_image(mensaje)) {
            console.log("Es una imagen válida!");
            obj.mensaje = this.getImageTag(mensaje);
          }
          else if (this.is_valid_yt_video(mensaje)) {
            console.log("Es un video de YouTube válido!");
            obj.mensaje = this.getEmbeddedCode(mensaje);
          }
          else {
            // Si no es una URL válida, sanitizar el texto
            console.log("Es texto normal, sanitizando...");
            obj.mensaje = this.sanitizeText(mensaje);
          }
        } else {
          obj.mensaje = '';
        }
        
        return JSON.stringify(obj);
      } catch (e) {
        console.log('Error processing message:', e);
        // En caso de error, devolver mensaje sanitizado
        return JSON.stringify({ 
          nombre: 'Usuario', 
          mensaje: this.sanitizeText(msg),
          color: '#000000'
        });
      }
    }
  
  
  
    
    
  
  // fin del modulo
  };
  