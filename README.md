# FriendMarket

**Predicciones entre amigos, reglas compartidas y créditos ficticios.** Proyecto académico de Blockchain, Universidad de Chile, hackathon del 27 de noviembre de 2026.

Una aplicación React/Vite conectada con ethers v6 a un contrato Solidity en Avalanche Fuji. El creador define una pregunta binaria, reglas, cierre, invitados y árbitro. Cada participante aporta créditos internos; el árbitro registra el resultado y cada ganador reclama su parte proporcional.

**No maneja dinero real.** Los créditos no son ERC-20, no son transferibles ni canjeables. El contrato no acepta AVAX. Las transacciones necesitan AVAX de testnet exclusivamente para gas.

## Core Wallet y MetaMask — actualización del 29 de noviembre de 2026

**Conectar wallet** permite elegir **Core Wallet** o **MetaMask**. Core es compatible con las llamadas EIP-1193 existentes, pero el uso exclusivo de `window.ethereum` no garantizaba qué extensión atendía una solicitud. Se añadió descubrimiento EIP-6963 (Core: `app.core.extension`, MetaMask: `io.metamask`) y respaldo `window.avalanche` para Core. Conexión, validación de cuenta/red, eventos y firma utilizan el mismo proveedor elegido.

La dirección del proyecto se utiliza por defecto si no hay URL, variable ni configuración local previa. Se conservan el contrato, ABI, bytecode, estilos, reglas y claves de almacenamiento local. No se desplegó ningún contrato en Fuji ni se enviaron transacciones durante esta actualización. Las instancias efímeras de las pruebas existen solamente en Ganache.

- **[Guía paso a paso para Core Wallet](docs/CORE_WALLET.md)**: instalación, misma cuenta, Fuji, conexión y prueba manual.
- **[Verificación de esta actualización](docs/CORE_VERIFICACION.md)**: pruebas realizadas, seguridad y límites.
- 25 pruebas locales aprobadas: 14 escenarios existentes y 11 de billeteras, incluidos ciclos completos con proveedores simulados de Core y MetaMask.
- Pendiente: aprobar conexiones y transacciones con las extensiones reales desde el navegador del usuario. El soporte implementado es para extensiones de escritorio; Core Mobile/WalletConnect queda fuera de este cambio.

## Estado comprobado

- Contrato compilado con Solidity 0.8.30, optimización 200, viaIR, EVM Shanghai.
- 14 pruebas automatizadas aprobadas en Ganache (EVM local). Incluyen lecturas del mismo adaptador utilizado por React.
- Interfaz revisada en navegador de escritorio y en viewport de 390 px: categorías, búsqueda, detalle, configuración, actividad y avisos sin wallet.
- Despliegue confirmado mediante consultas al RPC de Avalanche Fuji (chain ID 43113): transacción exitosa en el bloque 61733384, con valor enviado de 0 AVAX; solo se pagó gas de testnet.
- El bytecode de creación de la transacción y el código desplegado coinciden exactamente con el artefacto de FriendMarket comprobado.
- Web publicada en Vercel y código disponible en este repositorio público.
- Pendientes: completar y documentar el ciclo de mercado con participantes y árbitro en Fuji, y grabar el video. Las 14 pruebas locales no sustituyen esa demostración.
- Se reportó una alerta de MetaMask al conectar la wallet; su causa sigue sin confirmarse. La comprobación del despliegue no demuestra que la alerta fuera un falso positivo.

Los ejemplos del modo demo son ilustrativos y están marcados. La web ahora abre el contrato existente por defecto. Los errores de RPC no se sustituyen por datos ficticios.

## Demo y despliegue confirmado

Estado actualizado el **27 de noviembre de 2026**.

- [Abrir FriendMarket con el contrato del proyecto](https://friendmarket-ab-avalanche.vercel.app/?contract=0x7454B16082B4ED797A052fdC01a5aBD6e5FA0051).
- [Web publicada](https://friendmarket-ab-avalanche.vercel.app).
- [Repositorio público](https://github.com/renatocaceres018-art/friendmarket-ab-avalanche).

| Dato | Valor |
|---|---|
| Red | Avalanche Fuji C-Chain |
| Chain ID | `43113` |
| Dirección del contrato | `0x7454B16082B4ED797A052fdC01a5aBD6e5FA0051` |
| Transacción de despliegue | `0x154e1d868ad6a7aab055e1c42ba5eb57b7c60974c8cb79df3b0daf764358a3ed` |
| Bloque | `61733384` |
| Estado de la transacción | Exitosa (`status: 0x1`) |
| Valor enviado | 0 AVAX; gas pagado con AVAX de prueba |

[Ver transacción de despliegue en Snowtrace](https://testnet.snowtrace.io/tx/0x154e1d868ad6a7aab055e1c42ba5eb57b7c60974c8cb79df3b0daf764358a3ed) · [Ver contrato en Snowtrace](https://testnet.snowtrace.io/address/0x7454B16082B4ED797A052fdC01a5aBD6e5FA0051)

**Para usar este proyecto no vuelvas a desplegar el contrato.** Abre el enlace configurado o pega la dirección anterior en **Configurar Fuji → Contrato existente en Fuji → Usar este contrato**. Todos los participantes deben usar la misma dirección. Las lecturas públicas no requieren firmar transacciones.

La coincidencia del bytecode se comprobó consultando la red directamente; no implica que el código fuente esté verificado en Snowtrace ni constituye una auditoría de seguridad.

## Inicio rápido

Requiere Node.js **22.12+** (probado en 24.22.3) y npm.

```bash
npm ci
npm run compile
npm test
npm run dev
```

Abre la URL indicada por Vite (normalmente `http://localhost:5173`) en un navegador con Core Wallet o MetaMask. La app se puede explorar sin wallet. No abras `index.html` mediante `file://`.

```bash
npm run build       # compila el contrato y genera dist/
npm run preview     # sirve el build
npm run check:fuji  # confirma red y último bloque mediante RPC público
```

`npm ci` instala las versiones exactas de `package-lock.json`. Ganache puede avisar que usa su implementación JavaScript en Node 24; las pruebas ejecutadas pasaron con esa alternativa. Ganache es solo una dependencia local de pruebas, nunca se incluye en la aplicación web.

## Despliegue de una instancia nueva (opcional)

Estas instrucciones son para crear un espacio independiente. El contrato del proyecto ya está desplegado: usa la dirección indicada arriba para compartir sus mercados. Los pasos de participación siguientes describen el procedimiento, no una prueba completa ya realizada. Si MetaMask muestra una alerta de seguridad, revisa su causa antes de firmar y no desactives la protección para continuar.

1. Instala MetaMask desde su sitio oficial. Prepara cuentas de prueba A y B y un árbitro C.
2. Obtén AVAX de Fuji para gas desde el [faucet oficial](https://build.avax.network/console/primary-network/faucet). No compres AVAX de mainnet.
3. Abre **Configurar Fuji**, conecta MetaMask y elige **Desplegar contrato en Fuji**. Revisa red 43113 y firma. El contrato no tiene parámetros de constructor y se envía con valor 0.
4. Espera confirmación. La app verifica el bytecode, activa la dirección y descarga un JSON con dirección, hash y bloque reales.
5. Obtén los 1.000 créditos, crea un mercado e invita a B, con C como árbitro.
6. Comparte el enlace del mercado; incluye dirección del contrato e ID. B debe usar el mismo enlace.
7. A y B participan, C resuelve después del cierre y el ganador reclama. Guarda los enlaces de Snowtrace.

La dirección también puede configurarse en `.env` como `VITE_CONTRACT_ADDRESS=0x...` (solo una dirección pública) y reconstruyendo con `npm run build`. Sin variable, el usuario puede elegirla en la interfaz: prioridad URL > variable > configuración local > contrato del proyecto. El enlace compartido permite usar el mismo contrato desde otro navegador sin editar código.

## Reglas

| Regla | Implementación |
|---|---|
| Créditos iniciales | 1.000, una sola vez por dirección; sin recargas ni transferencias |
| Invitados | 1 a 20 entradas; creador incluido automáticamente; duplicados no aumentan permisos |
| Participación | Una por wallet y mercado, monto entero positivo dentro del saldo |
| Árbitro | Inmutable; no puede participar; informa resultado con justificación |
| Cierre | `block.timestamp < closesAt`; hasta 365 días desde creación |
| Resolución | Desde cierre incluido hasta cierre + 24 h excluido |
| Premio | `floor(aporte ganador × fondo total / aportes al lado ganador)` |
| Sin una alternativa | Al resolver se cancela y se devuelve a todos |
| Evento ambiguo | Árbitro puede cancelar después del cierre, dejando razón pública |
| Sin resolución | Cualquier dirección puede activar cancelación desde cierre + 24 h |
| Mercado vacío | Creador puede cancelar; no puede hacerlo si ya hay aportes |
| Reclamo | Una vez; nunca se envía crédito automáticamente por reloj |
| Redondeo | Sobrante quemado contablemente tras el último ganador; evento y contador públicos |

Ejemplo: A aporta 100 al Sí, B 300 al Sí, C 600 al No. Fondo 1.000. Gana Sí: A cobra 250, B 750, C 0. Los cobros incluyen el aporte inicial; saldos finales A=1.150, B=1.450, C=400.

## Arquitectura

```mermaid
flowchart TD
  UI["React + Vite"] -->|Lecturas de un mismo bloque| RPC["RPC de Avalanche Fuji"]
  UI -->|Solicitud de firma| Wallet["Core Wallet / MetaMask"]
  Wallet -->|Transacción firmada| RPC
  RPC --> Contract["FriendMarket.sol"]
  Ref["Árbitro y evidencia externa"] --> Wallet
  Contract -->|Estado y eventos| Explorer["Explorador Fuji"]
```

La interfaz y el hosting se pueden modificar. El contrato desplegado no tiene administrador, proxy ni funciones de actualización. El árbitro es un oráculo humano: Blockchain comprueba su permiso, no la veracidad de su afirmación. Las invitaciones no dan confidencialidad.

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `contracts/FriendMarket.sol` | Registro, reglas, saldos, permisos, reparto y reembolsos |
| `src/main.jsx` | Pantallas React, formularios, firma, confirmaciones, modales y despliegue desde la billetera seleccionada |
| `src/chain.mjs` | Red Fuji, ethers, verificación de código, lecturas coherentes, conversión de datos y errores |
| `src/wallets.mjs` | Descubrimiento de Core/MetaMask y sus eventos; sin librerías adicionales |
| `src/demo.mjs` | Ejemplos visuales; nunca se confunden con el registro real |
| `src/styles.css` | Identidad visual, accesibilidad y diseño adaptable |
| `src/generated/FriendMarket.json` | ABI y bytecode generados del contrato; no editar a mano |
| `scripts/compile.mjs` | Compila Solidity y emite ABI, bytecode y entrada estándar para verificación |
| `scripts/check-fuji.mjs` | Consulta real al RPC de Fuji, sin firmar ni desplegar |
| `test/contract.test.mjs` | Pruebas EVM de reglas y adaptador de frontend |
| `artifacts/standard-input.json` | Se genera al compilar; fuentes y configuración para verificar el contrato |
| `vite.config.js`, `index.html` | Configuración de Vite y entrada HTML |
| `package.json`, `package-lock.json` | Comandos y dependencias exactas |
| `.env.example` | Plantilla para dirección pública del contrato |
| `.github/workflows/ci.yml` | Compilación, pruebas y build en GitHub Actions |
| `vercel.json` | Configuración del alojamiento estático opcional |
| `docs/` | Manual, reglas técnicas, revisión del original, pruebas, guion, preguntas y checklist |

## Documentación

- [Instalación, despliegue y demo](docs/MANUAL.md)
- [Diseño técnico y amenazas](docs/ARQUITECTURA.md)
- [Revisión del código anterior](docs/REVISION_BASE.md)
- [Pruebas y limitaciones de verificación](docs/PRUEBAS.md)
- [Guion y preguntas de defensa](docs/VIDEO_Y_DEFENSA.md)
- [Checklist docente y evidencias](docs/CHECKLIST.md)
- [Fuentes oficiales](docs/FUENTES.md)

## Limitaciones relevantes

No hay auditoría independiente ni prueba completa en Fuji todavía. El árbitro puede mentir o cancelar injustamente, incluso usando otra wallet. Una wallet no equivale a una persona: el faucet de créditos no resiste ataques de múltiples identidades. Las preguntas y direcciones son públicas. Se depende de un RPC público y de la disponibilidad del hosting; cualquiera puede reutilizar el código y apuntar al mismo contrato. Consultas e historial paginados de 12 entradas; búsqueda y categorías operan sobre la página visible. Solo se aceptan contratos con el bytecode exacto de este build, evitando que un enlace cambie silenciosamente las reglas.

El ZIP previo y el PDF educativo se revisaron completos. `GUIA.md` del profesor no estaba disponible: no se presume conformidad con requisitos no vistos. La duración de 90 segundos del guion es propuesta, pendiente de la guía.

Licencia MIT. Basado en el código académico previo FriendMarket facilitado por el usuario; extendido y probado para esta entrega.
