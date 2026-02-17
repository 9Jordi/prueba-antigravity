document.addEventListener('DOMContentLoaded', () => {
    // PWA Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(() => console.log('Service Worker Registrado'))
            .catch(err => console.error('Error al registrar SW:', err));
    }

    // Referencias al DOM
    const btn = document.getElementById('click-btn');
    const resetBtn = document.getElementById('reset-btn');
    const countDisplay = document.getElementById('count');
    const container = document.querySelector('.glass-card');

    // Estado inicial (recuperar de localStorage si existe)
    let count = parseInt(localStorage.getItem('clickCount')) || 0;

    const messageEl = document.getElementById('success-message');

    // Función para actualizar la UI
    const updateDisplay = (animate = false) => {
        countDisplay.textContent = count;

        if (count >= 10) {
            messageEl.classList.add('visible');
        } else {
            messageEl.classList.remove('visible');
        }

        if (animate) {
            // Reiniciar animación
            countDisplay.classList.remove('pop');
            void countDisplay.offsetWidth; // Trigger reflow
            countDisplay.classList.add('pop');

            // Efecto de inclinación aleatoria en la tarjeta para dinamismo
            const tiltX = (Math.random() - 0.5) * 4; // -2 to 2 deg
            const tiltY = (Math.random() - 0.5) * 4;
            container.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.02)`;

            setTimeout(() => {
                container.style.transform = '';
            }, 300);
        }
    };

    // Inicializar display
    updateDisplay();

    // Event Listener
    btn.addEventListener('click', () => {
        count++;
        localStorage.setItem('clickCount', count);
        updateDisplay(true);

        // Enviar evento al webhook de n8n
        // Usamos la URL local directa para evitar problemas de CORS y bloqueos de red
        const n8nUrl = 'http://localhost:5678/webhook/webhook'; // El nodo webhook de n8n por defecto es /webhook/{path/ID}

        console.log(`Intentando conectar a: ${n8nUrl}`);

        fetch(n8nUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                event: 'clic',
                timestamp: new Date().toISOString(),
                count: count
            })
        })
            .then(response => {
                if (response.ok) {
                    console.log('✅ Status: ' + response.status);
                } else {
                    alert('⚠️ n8n Error: ' + response.status);
                }
            })
            .catch(err => {
                alert('❌ Conexión Fallida: ' + err.message);
                console.error(err);
            });

        // Efecto de sonido sutil (opcional, generado con Web Audio API para no depender de assets)
        playClickSound(800, 300);
    });

    // Reset Listener
    resetBtn.addEventListener('click', () => {
        count = 0;
        localStorage.setItem('clickCount', count);
        updateDisplay();

        // Efecto diferente para reset (más grave)
        playClickSound(400, 100);
    });

    // Función de sonido simple
    const audioContent = new (window.AudioContext || window.webkitAudioContext)();

    function playClickSound(startFreq = 800, endFreq = 300) {
        if (audioContent.state === 'suspended') {
            audioContent.resume();
        }

        const oscillator = audioContent.createOscillator();
        const gainNode = audioContent.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(startFreq, audioContent.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(endFreq, audioContent.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.1, audioContent.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContent.currentTime + 0.1);

        oscillator.connect(gainNode);
        gainNode.connect(audioContent.destination);

        oscillator.start();
        oscillator.stop(audioContent.currentTime + 0.1);
    }
    // Weather Feature for Villarreal
    const updateWeatherTheme = async () => {
        const weatherInfoEl = document.getElementById('weather-info');
        const weatherContainer = document.getElementById('weather-container');

        // Helper to set visuals
        const setVisuals = (className, particlesHTML = '') => {
            document.body.className = ''; // Reset classes
            document.body.classList.add(className);
            if (weatherContainer) {
                weatherContainer.innerHTML = particlesHTML;
            }
        };

        try {
            // Coordenadas de Villarreal, España
            const lat = 39.9378;
            const lon = -0.1014;

            // Obtener clima de Open-Meteo
            const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
            const weatherData = await weatherRes.json();

            const code = weatherData.current_weather.weathercode;
            const isDay = weatherData.current_weather.is_day; // 1 = día, 0 = noche

            // Debug mapping codes
            // WMO Weather interpretation codes (WW)
            // 0		Clear sky
            // 1, 2, 3	Mainly clear, partly cloudy, and overcast
            // 45, 48	Fog and depositing rime fog
            // 51, 53, 55	Drizzle: Light, moderate, and dense intensity
            // 56, 57	Freezing Drizzle: Light and dense intensity
            // 61, 63, 65	Rain: Slight, moderate and heavy intensity
            // 66, 67	Freezing Rain: Light and heavy intensity
            // 71, 73, 75	Snow fall: Slight, moderate, and heavy intensity
            // 77		Snow grains
            // 80, 81, 82	Rain showers: Slight, moderate, and violent
            // 85, 86	Snow showers slight and heavy
            // 95 *	Thunderstorm: Slight or moderate
            // 96, 99 *	Thunderstorm with slight and heavy hail

            let weatherText = '';
            let icon = '';

            // Logic to select theme
            if (code <= 1) {
                // Clear / Mainly clear
                if (isDay) {
                    setVisuals('weather-warm weather-sunny');
                    icon = '☀️';
                } else {
                    setVisuals('weather-cool weather-night');
                    icon = '🌙';
                }
            } else if (code <= 3 || code === 45 || code === 48) {
                // Cloudy / Fog
                setVisuals('weather-cool weather-cloudy', '<div class="cloud cloud-1"></div><div class="cloud cloud-2"></div>');
                icon = '☁️';
            } else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code === 95 || code === 96 || code === 99) {
                // Rain / Drizzle / Thunderstorm
                setVisuals('weather-cool weather-rain', '<div class="rain-layer"></div><div class="rain-layer"></div>');
                icon = 'Vm Rain';
                if (code >= 95) icon = '⚡';
                else icon = '🌧️';
            } else if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
                // Snow
                setVisuals('weather-cool weather-snow', '<div class="snow-layer"></div><div class="snow-layer"></div>');
                icon = '❄️';
            } else {
                // Fallback
                setVisuals('weather-cool weather-cloudy', '<div class="cloud cloud-1"></div>');
                icon = '⛅';
            }

            // Descriptions Map
            const weatherDescriptions = {
                0: 'Cielo despejado',
                1: 'Mayormente despejado',
                2: 'Parcialmente nublado',
                3: 'Nublado',
                45: 'Niebla',
                48: 'Niebla con escarcha',
                51: 'Llovizna ligera',
                53: 'Llovizna moderada',
                55: 'Llovizna densa',
                56: 'Llovizna helada',
                57: 'Llovizna helada densa',
                61: 'Lluvia leve',
                63: 'Lluvia moderada',
                65: 'Lluvia fuerte',
                66: 'Lluvia helada leve',
                67: 'Lluvia helada fuerte',
                71: 'Nevada ligera',
                73: 'Nevada moderada',
                75: 'Nevada fuerte',
                77: 'Granizo',
                80: 'Chubascos leves',
                81: 'Chubascos moderados',
                82: 'Chubascos violentos',
                85: 'Chubascos de nieve leves',
                86: 'Chubascos de nieve fuertes',
                95: 'Tormenta',
                96: 'Tormenta con granizo',
                99: 'Tormenta con granizo fuerte'
            };

            const desc = weatherDescriptions[code] || 'Clima variado';
            weatherText = `${icon} Hoy en Villarreal: ${desc}`;

            if (weatherInfoEl) {
                weatherInfoEl.textContent = weatherText;
                weatherInfoEl.style.opacity = '1';
            }

        } catch (err) {
            console.error('No se pudo actualizar el clima:', err);
            setVisuals('weather-sunny'); // Default upbeat fallack
            if (weatherInfoEl) weatherInfoEl.textContent = 'Hoy en Villarreal: Clima no disponible';
        }
    };

    updateWeatherTheme();
});