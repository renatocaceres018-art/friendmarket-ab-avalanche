# Manual de instalación y ejecución

## 1. Lo mínimo para comenzar

Descomprime el ZIP y abre una terminal en `FriendMarket`. Instala Node.js LTS 22.12 o superior. En Windows puedes usar PowerShell o la terminal de VS Code. La aplicación no pide claves privadas ni frase de recuperación. Todos los comandos siguientes se ejecutan en la carpeta del proyecto.

```bash
npm ci
npm run compile
npm test
npm run dev
```

Vite imprime la URL local. Ábrela con MetaMask instalada. Deja esa terminal abierta. `Ctrl+C` detiene el servidor. Para probar el paquete listo para publicar: `npm run build` y luego `npm run preview`.

No necesitas ejecutar una blockchain local para usar Fuji. Ganache se inicia y destruye en memoria únicamente al ejecutar `npm test`; sus wallets simuladas no pertenecen a Fuji y no deben recibir fondos.

## 2. Cuentas y red

Prepara tres cuentas en MetaMask: A creador/participante, B amigo/participante y C árbitro. Para demostrar reparto desigual, añade D como tercer participante. Copia únicamente sus direcciones públicas. Obtén AVAX de prueba para las cuentas que enviarán transacciones.

| Campo | Valor |
|---|---|
| Nombre | Avalanche Fuji C-Chain |
| Chain ID | 43113 / 0xa869 |
| RPC | https://api.avax-test.network/ext/bc/C/rpc |
| Moneda de gas | AVAX de testnet |
| Explorador | https://testnet.snowtrace.io |
| Alternativa oficial | https://explorer-test.avax.network/c-chain |

El botón de conexión solicita el cambio de red y, si no existe, solicita agregarla. Revisa la confirmación en MetaMask. Si rechazas, puedes volver a conectar. Al cambiar cuenta o red, la app desconecta su sesión: vuelve a pulsar Conectar wallet.

Faucet: https://build.avax.network/console/primary-network/faucet . Puede pedir cuenta Builder Hub, wallet conectada y estar sujeto a límites de disponibilidad. Son pasos externos que completa el usuario.

## 3. Desplegar desde la aplicación (ruta recomendada)

1. Abre Configurar Fuji y conecta la cuenta A.
2. Pulsa Desplegar contrato en Fuji. Solo se debe hacer una vez por espacio compartido; no despliegues uno por amigo.
3. En MetaMask verifica Fuji, creación de contrato y valor 0. Confirma el gas de prueba.
4. Espera la confirmación. La app obtiene el recibo, dirección y hash; verifica el código y activa el contrato.
5. Guarda `FriendMarket_despliegue_Fuji.json`, descargado automáticamente. Contiene información pública, no claves.
6. Abre el hash en Snowtrace. Comprueba Success, From, Contract Address, bloque y gas.

Si la wallet reemplaza una transacción mediante aceleración, la app usa el recibo del reemplazo confirmado. Si la cancelas o falla, no muestra éxito. No vuelvas a desplegar por una simple demora sin comprobar el hash.

## 4. Demo con tres cuentas

1. A: Conectar, abrir la wallet y Obtener 1.000 créditos. Solo se puede una vez por dirección.
2. A: Crear mercado. Pregunta de ejemplo: «¿El equipo publicará el enlace de prueba antes del cierre?». Define fuente y condición comprobables, cierre a 5 minutos, C árbitro, B invitado. A ya queda invitado.
3. A: Abre el mercado y aporta 100 al Sí. Comparte el enlace con B.
4. B: Abre el mismo enlace. Conecta su cuenta y recibe 1.000 créditos. Aporta 300 al No.
5. Revisa fondo: Sí=100, No=300. Los porcentajes 25%/75% corresponden a créditos.
6. Espera al cierre real de Fuji. No cambies el reloj de tu computador para intentar saltarlo: el contrato usa el bloque.
7. C: Abre el enlace, conecta y registra Sí con una justificación basada en la evidencia acordada.
8. A: Conecta y reclama 400. Saldo final A=1.300 y B=700.
9. Guarda las transacciones de creación, aportes, resolución y reclamo. Intenta reclamar de nuevo: no habrá saldo cobrable.

No anuncies un resultado falso para acelerar la demo. Puedes crear un evento de prueba que realmente ocurra antes del cierre y grabar después. La cuenta C no necesita recibir créditos para arbitrar, pero sí AVAX de prueba para gas.

## 5. Reembolsos

- Una sola alternativa financiada: el árbitro resuelve tras el cierre y el contrato cancela automáticamente; cada participante reclama su aporte.
- Evento ambiguo/suspendido: el árbitro puede cancelar después del cierre con una razón pública.
- Árbitro ausente: desde cierre + 24 horas cualquier cuenta activa devolución. No hay tarea automática ni cron.
- Mercado vacío: su creador puede cancelarlo. Esta facultad desaparece tras el primer aporte.

## 6. Publicar en GitHub y Vercel

El código entregado está listo; la cuenta de GitHub debe autenticarse. Crea un repositorio público vacío con nombre `friendmarket`. Desde la carpeta extraída:

```bash
git init
git add .
git commit -m "Build FriendMarket academic MVP"
git branch -M main
```

En GitHub copia la URL REAL de tu repositorio. Usa `git remote add origin URL_REAL_COPIADA` y `git push -u origin main`. El texto `URL_REAL_COPIADA` es un marcador, no un repositorio existente. Si ya tienes un remoto, consérvalo y usa otro nombre. No publiques `.env`, claves ni `node_modules`.

En Vercel, importa ese repositorio: framework Vite, build `npm run build`, salida `dist`. Usa el plan gratuito elegible para tu cuenta y no actives servicios de pago. También puedes alojar `dist` en cualquier hosting estático HTTPS gratuito. GitHub Pages requiere configurar base/ruta si se sirve bajo un subdirectorio; esta entrega está configurada para raíz de dominio.

La app publicada por esta entrega usa alojamiento estático compatible. No necesitas Vercel para usarla si su URL ya está activa. GitHub público sigue siendo un entregable distinto.

## 7. Verificación del código del contrato

`npm run compile` genera `artifacts/standard-input.json` con las fuentes completas, incluido OpenZeppelin, y configuración exacta. Para verificación con entrada JSON estándar selecciona Solidity 0.8.30, Shanghai, optimizer 200, viaIR=true y contrato `contracts/FriendMarket.sol:FriendMarket`. Constructor sin argumentos. La verificación de código en un explorador es distinta de que una transacción aparezca allí.

Remix es alternativa para inspeccionar/compilar: usa exactamente las mismas fuentes y ajustes. Como la aplicación compara el hash del bytecode completo (incluidos metadatos), cambios de rutas, compilador o configuración pueden producir una dirección que no acepta esta interfaz. Desplegar desde la aplicación evita esa diferencia. Para una modificación legítima, recompila app y contrato juntos.

## 8. Problemas frecuentes

| Mensaje/síntoma | Acción |
|---|---|
| MetaMask no encontrada | Abrir en navegador con extensión o navegador integrado de MetaMask |
| No hay contrato en esa dirección | Verificar red Fuji y dirección del contrato, no la wallet |
| Código no coincide | Usar el contrato de esta versión o recompilar/desplegar ambos juntos |
| Gas insuficiente | Obtener AVAX de Fuji; los créditos internos no pagan gas |
| Wallet no invitada | Usar una de las direcciones fijadas al crear el mercado |
| Árbitro no puede participar | Cambiar a una cuenta invitada distinta del árbitro |
| Mercado cerrado | Crear otro para nuevas participaciones; no hay reapertura |
| RPC falla | Reintentar actualizar; no se sustituyen datos por ejemplos |
| Datos de otra cuenta | Reconectar al cambiar cuenta en MetaMask |
| No recibo de despliegue | Revisar hash en wallet/explorador antes de repetir |

## 9. Qué guardar para entregar

URL publicada que incluya el contrato, URL del repositorio público, dirección Fuji, hashes reales y URL del video. Completa `docs/evidencias.template.json`. Revisa `GUIA.md` cuando el profesor la entregue o puedas acceder a ella. No envíes este archivo con `null` como si fueran evidencias completas.
