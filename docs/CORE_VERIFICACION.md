# Verificación de Core Wallet — 29/11/2026

## Alcance del cambio

Se revisaron el contexto recuperado de los chats anteriores, el repositorio actual y las referencias oficiales de Core. Antes de editar se constató que `connectWallet` usa EIP-1193 y ethers BrowserProvider: compatibles con Core. La limitación estaba en la selección única de `window.ethereum`, también usada por los eventos y la validación previa a las transacciones. Eso puede elegir otra extensión cuando Core y MetaMask conviven.

Se agregó un selector dentro de los modales existentes, descubrimiento EIP-6963, respaldo `window.avalanche` y una sesión ligada al proveedor elegido. Los textos de firma identifican la billetera seleccionada. Se mantienen Fuji 43113 y el contrato `0x7454B16082B4ED797A052fdC01a5aBD6e5FA0051`, ahora también valor por defecto para visitas nuevas. URL, variable y configuración previa conservan prioridad.

Sin cambios en Solidity, ABI, bytecode, versiones de dependencias o CSS. Se corrigió únicamente la marca `optional` de fsevents (dependencia de macOS de Ganache) en el lockfile: npm 10 en GitHub Actions la trataba como obligatoria en Linux y fallaba con EBADPLATFORM antes de ejecutar pruebas. Sin despliegues de contratos ni firmas en Fuji. Se mantiene la función preexistente de despliegue para no eliminar funcionalidades, pero no debe utilizarse para este proyecto.

## Pruebas realizadas

| Comprobación | Evidencia y alcance |
|---|---|
| Compilación y build | `npm run build`: exitoso; artefacto generado sin diferencias respecto del original. |
| Contrato | 14 pruebas previas aprobadas nuevamente en Ganache. Permisos, cierre, resolución, reparto, devoluciones, doble cobro y conservación contable. |
| Integración de billeteras | 11 pruebas nuevas aprobadas; total `npm test`: 25 aprobadas, 0 fallidas. |
| Coexistencia | Dos proveedores simulados, selección por identidad, Core sin confundirse con MetaMask y detección tardía. |
| Seguridad de sesión | Cuenta/red modificadas bloquean la escritura; conexión rechazada; billetera ausente; red desconocida; billetera que permanece en mainnet; escucha y limpieza de eventos solo del proveedor seleccionado. |
| Ciclo completo por proveedor | Ganache: crear, aportar 100/100 con dos cuentas, resolver con tercera, cobrar 200; saldos finales 1.100/900, historial y fondo vacío. El proveedor no seleccionado falla si recibe llamadas. |
| Navegador | Portada con datos reales, selector Core/MetaMask, aviso de extensión ausente para ambas opciones, cierre del selector y detalle del mercado #1. No había extensiones reales conectadas. |
| Lectura Fuji | Bloque 61818358: bytecode validado por hash; 1 mercado, 2.000 créditos emitidos, 100 bloqueados. Mercado #1: Sí 100, No 0, abierto en contrato pero plazo de participación cerrado. No se envió ninguna transacción. |

Las instancias creadas por las pruebas son efímeras y exclusivamente locales. La red local usa chain ID 43113 para probar los mismos controles, pero **no es Avalanche Fuji**. Ninguna prueba local acredita una firma real en Core/MetaMask.

## Seguridad revisada

- Las solicitudes usan solo el proveedor elegido; cada escritura comprueba cuenta y red. Los cambios de cuenta, red y desconexión invalidan la sesión.
- Se conserva la comprobación del hash del bytecode antes de activar un contrato.
- El código no solicita frases/claves ni firmas de mensajes arbitrarios; no incorpora aprobaciones ERC-20, transferencias nativas ni llamadas de drenaje. Las funciones del contrato no son payable y no realizan llamadas externas.
- React conserva el renderizado de texto escapado. Los metadatos de proveedores son no confiables: se usan nombres, enlaces e iconos fijos, sin renderizar SVG ni HTML aportado por una extensión. EIP-6963 no autentica criptográficamente la identidad de una extensión: deben instalarse desde fuentes oficiales.
- Se mantienen claves de almacenamiento `fm.contract`, `fm.txs.<contrato>` y `fm.deployment.<contrato>`; no se borra almacenamiento. Los saldos e historial de participación viven en Fuji y dependen de la dirección pública.
- No se desactivaron protecciones ni se añadieron excepciones a las billeteras. No se verificó la causa exacta de la alerta de MetaMask; no se declara falso positivo confirmado.
- `npm audit --omit=dev` reportó 29 entradas (1 baja, 6 moderadas, 18 altas, 4 críticas). 27 entradas están dentro del árbol empaquetado de Ganache, usado solo en pruebas locales; las otras corresponden a ethers por su dependencia `ws` y a `ws`. La aplicación Vite usa la variante de navegador de ethers; no expone un servidor Node/WebSocket ni Ganache. Estos hallazgos siguen pendientes en las herramientas locales y no se ocultan como auditoría limpia. No se aplicó una actualización masiva de dependencias para esta integración acotada.

La revisión de código y las pruebas no constituyen una auditoría independiente ni garantizan ausencia de vulnerabilidades. Las limitaciones originales de árbitro humano, identidades múltiples, preguntas públicas y dependencia del RPC permanecen documentadas en el README.

## Pendiente con el usuario

1. Instalar/configurar Core en su computador y seleccionar la misma dirección.
2. Aprobar conexión y cambios de red con la extensión real.
3. Ejecutar creación, participación, resolución y cobro en el contrato existente y guardar hashes de Fuji.
4. Confirmar coexistencia real de ambas extensiones, rechazo de firma, cambios de cuenta/red y comportamiento con gas insuficiente.
5. Si persiste una alerta, solicitar revisión al proveedor manteniendo las protecciones activadas.

Procedimiento exacto en [CORE_WALLET.md](CORE_WALLET.md).
