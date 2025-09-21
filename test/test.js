var val = require('../libs/unalib');
var assert = require('assert');


describe('unalib', function(){


  describe('funcion is_valid_phone', function(){

    it('deberia devolver true para 8297-8547', function(){

      assert.equal(val.is_valid_phone('8297-8547'), true);

    });

    it('deberia devolver false para 8297p-8547', function(){

      assert.equal(val.is_valid_phone('8297p-8547'), false);

    });

  });


  describe('funcion is_valid_url_image', function(){

    it('deberia devolver true para http://image.com/image.jpg', function(){

      assert.equal(val.is_valid_url_image('http://image.com/image.jpg'), true);

    });

    it('deberia devolver true para http://image.com/image.gif', function(){

      assert.equal(val.is_valid_url_image('http://image.com/image.gif'), true);

    });
    
  });

  describe('funcion is_valid_yt_video', function(){

    it('deberia devolver true para http://image.com/image.jpg', function(){

      assert.equal(val.is_valid_yt_video('https://www.youtube.com/watch?v=qYwlqx-JLok'), true);

    });

  });

  // Tests para validación de URLs de imágenes
  describe('Validación de URLs de Imágenes', function(){

    it('deberia validar correctamente URLs de imágenes JPG', function(){
      assert.equal(val.is_valid_url_image('https://ejemplo.com/foto.jpg'), true);
    });

    it('deberia validar correctamente URLs de imágenes PNG', function(){
      assert.equal(val.is_valid_url_image('https://sitio.com/imagen.png'), true);
    });

    it('deberia rechazar URLs que no son imágenes', function(){
      assert.equal(val.is_valid_url_image('https://sitio.com/archivo.txt'), false);
    });

  });

  // Tests para validación de URLs de videos
  describe('Validación de URLs de Videos', function(){

    it('deberia validar YouTube con formato watch', function(){
      assert.equal(val.is_valid_yt_video('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), true);
    });

    it('deberia validar YouTube con formato youtu.be', function(){
      assert.equal(val.is_valid_yt_video('https://youtu.be/dQw4w9WgXcQ'), true);
    });

    it('deberia rechazar URLs que no son de YouTube', function(){
      assert.equal(val.is_valid_yt_video('https://vimeo.com/123456'), false);
    });

  });

  // Tests para prevención de inyección de scripts
  describe('Prevención de Inyección de Scripts', function(){

    it('deberia sanitizar texto con script tags', function(){
      var input = JSON.stringify({
        nombre: 'Usuario',
        mensaje: '<script>alert("hack")</script>',
        color: '#000000'
      });
      var result = JSON.parse(val.validateMessage(input));
      assert.equal(result.mensaje.includes('<script>'), false);
    });

    it('deberia escapar caracteres peligrosos', function(){
      var input = JSON.stringify({
        nombre: 'Usuario',
        mensaje: '<img src="x" onerror="alert(1)">',
        color: '#000000'
      });
      var result = JSON.parse(val.validateMessage(input));
      assert.equal(result.mensaje.includes('<img'), false);
      assert.equal(result.mensaje.includes('&lt;'), true);
    });

    it('deberia sanitizar nombre de usuario', function(){
      var input = JSON.stringify({
        nombre: '<script>alert("xss")</script>',
        mensaje: 'Hola mundo',
        color: '#000000'
      });
      var result = JSON.parse(val.validateMessage(input));
      assert.equal(result.nombre.includes('<script>'), false);
    });

  });

});







