export const sensorErrors={
  sensor:['El sensor no pudo iniciar. Cierra otras apps de cámara e inténtalo otra vez.','Camera unavailable. Close other camera apps and try again.'],
  key:['Presage no aceptó esta clave. Reinicia el lanzador con la clave correcta.','Key rejected. Restart the local launcher with your Presage key.'],
  busy:['Ya hay otra sesión. Detén la cámara en la otra pestaña.','A session is running. Stop the camera in the other tab.'],
  time:['Se alcanzó el límite local de 12 minutos. Se apagó la cámara.','12-minute session limit reached. Camera off.'],
  timeout:['No llegaron lecturas. Prueba con luz frontal y la cara centrada.','No readings. Try front lighting and center your face.'],
  permission:['Tu clave no tiene acceso a esta señal. Prueba sin parpadeo o usa un botón.','Metric unavailable. Turn off blink support or try one switch.'],
  limit:['Créditos gratuitos agotados. Continúa con un botón.','Free credits exhausted. Continue with a switch.'],
  network:['Presage no pudo establecer la conexión. Comprueba la red.','Could not reach Presage. Check your connection.'],
  device:['Cámara no disponible. Comprueba si otra aplicación la está usando.','Camera unavailable. Check for other apps using it.'],
  slow:['Imágenes insuficientes por segundo. Cierra otras aplicaciones.','Frame rate too low. Close other applications.'],
  config:['La configuración no es compatible. Prueba sin parpadeo.','Unsupported configuration. Try turning blink assist off.'],
  decode:['No se pudo interpretar la señal.','Signal could not be read.']
}
const tips={
  1:['Coloca la cara frente a la cámara','Face the camera'],
  2:['Solo una persona en el encuadre','One person in view'],
  3:['Centra el rostro','Center your face'],
  4:['Ajusta la distancia a la cámara','Adjust the distance'],
  5:['Busca más luz frontal','Add front lighting'],
  6:['Reduce la luz directa','Reduce glare'],
  7:['Incluye los hombros en el encuadre','Include shoulders in frame'],
  10:['Ajustando la cámara…','Adjusting the camera…'],
  11:['Baja frecuencia de imagen','Frame rate too low'],
  12:['Estabiliza la posición','Hold still for a moment'],
  13:['Aléjate un poco','Move back a little'],
  14:['Acércate un poco','Move closer'],
  15:['Baja un poco el rostro','Lower your face'],
  16:['Sube un poco el rostro','Raise your face'],
  17:['Mira de frente','Face forward']
}
export const guidance=(code,en)=> (tips[code]||['Buscando señal estable…','Waiting for a stable signal…'])[en?1:0]
export const consent=[
  'La cámara del equipo se usa para detectar una sonrisa y, si lo eliges, parpadeos o el gesto O. El SDK nativo de Presage procesa la imagen y se conecta a Presage para la autenticación y el servicio. Telemetría del SDK desactivada. El juego solo recibe valores de control temporales. No guarda ni publica vídeo, imágenes o mediciones. Se detiene al salir de la pestaña, pulsar Detener o tras 12 minutos. Puede consumir créditos del plan.',
  'The local camera detects a smile and, if enabled, blinks or the O gesture. Presage’s native SDK processes frames and connects to Presage for authentication and service. SDK telemetry is off. The game receives transient switch data only. It does not save or publish video, images or measurements. Stop at any time. Leaving the tab or reaching 12 minutes stops the session. SDK credits may be used.'
]
