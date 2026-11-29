# Usar Core Wallet en FriendMarket

Actualización: 29 de noviembre de 2026. Camino recomendado: **Core Extension en Chrome, la misma cuenta de prueba y el contrato existente**. No es necesario migrar mercados ni desplegar nada.

## 1. Instalar la extensión oficial

1. Abre [core.app/download](https://core.app/download/) en Chrome en tu computador.
2. Sigue el enlace de Core Extension a Chrome Web Store. Comprueba que llegaste desde el dominio oficial.
3. Pulsa Añadir a Chrome y confirma la instalación. Fija Core en la barra de extensiones si te resulta cómodo.
4. Puedes mantener MetaMask instalada y sus protecciones activas. El selector de FriendMarket distingue ambas extensiones.

## 2. Elegir la cuenta correcta

Los créditos, invitaciones, participaciones y el rol de árbitro pertenecen a una **dirección pública 0x…**, no a la marca de la billetera. Crear una cuenta nueva en Core genera otra identidad y no permite cobrar ni resolver en nombre de la anterior. Los datos anteriores siguen en Fuji.

1. Anota únicamente la dirección pública de la cuenta de prueba que utilizabas en MetaMask.
2. Si ya tienes esa cuenta disponible en Core o en un Ledger, selecciónala/conéctala y compara los 42 caracteres de su dirección C-Chain/EVM.
3. Si no está, usa personalmente **Access Existing Wallet** durante la configuración inicial o el selector de cuenta → **My Wallets → +** para importar una cuenta existente. Core documenta importación mediante frase, clave individual y Ledger. La importación se realiza **exclusivamente dentro de la extensión oficial en tu computador**. Sigue la [guía oficial de importación](https://support.core.app/en/articles/6821877-core-extension-how-can-i-import-an-account) para la modalidad que corresponda a tu cuenta.
4. No envíes claves, frases o contraseñas por chat, correo o capturas; no las introduzcas en FriendMarket, Vercel ni GitHub. No se necesitan para modificar o verificar esta aplicación.
5. Comprueba que la dirección pública final coincide exactamente. Una cuenta importada individualmente en MetaMask puede no aparecer al recuperar otra frase; la comparación de la dirección es obligatoria. No uses una cuenta con fondos reales para esta demo.
6. Si prefieres una cuenta nueva de prueba, puedes usarla, pero necesitará invitación y registro propios. No recupera los créditos ni permisos de la anterior y no existe una función para trasladarlos.

## 3. Configurar Avalanche Fuji

1. Desbloquea Core.
2. En Settings/Configuración activa **Testnet Mode** (según versión puede estar en Advanced/Avanzado).
3. Selecciona **Avalanche Fuji C-Chain**, no Avalanche mainnet, X-Chain ni P-Chain.
4. Verifica estos datos si necesitas agregar la red manualmente:

| Campo | Valor |
|---|---|
| Nombre | Avalanche Fuji C-Chain |
| Chain ID decimal | `43113` |
| Chain ID hexadecimal | `0xa869` |
| RPC | `https://api.avax-test.network/ext/bc/C/rpc` |
| Símbolo | AVAX |
| Explorador | `https://testnet.snowtrace.io` |

FriendMarket solicita el cambio a Fuji y, si la billetera devuelve red desconocida, solicita agregarla. Si Core rechaza el cambio, activa Testnet Mode manualmente y vuelve a conectar. La aplicación comprueba la red antes de aceptar la conexión y antes de cada escritura.

## 4. Obtener gas de prueba

1. Si ya usas la misma dirección, revisa si conserva AVAX de Fuji: cambiar de extensión no mueve su saldo.
2. Si falta gas, usa el [faucet de Core](https://core.app/tools/testnet-faucet/) o el [faucet de Avalanche Builder Hub](https://build.avax.network/console/primary-network/faucet).
3. Sigue los requisitos que muestre el faucet, que pueden cambiar. Pide tokens para **Fuji C-Chain** y tu dirección pública.
4. No compres ni transfieras AVAX de mainnet para esta tarea. El gas de Fuji es independiente de los 1.000 créditos ficticios de FriendMarket.

## 5. Conectar al proyecto existente

1. Abre [FriendMarket con el contrato del proyecto](https://friendmarket-ab-avalanche.vercel.app/?contract=0x7454B16082B4ED797A052fdC01a5aBD6e5FA0051).
2. Recarga la página después de instalar Core.
3. Pulsa **Conectar wallet → Core Wallet**.
4. En Core comprueba el dominio, selecciona tu cuenta de prueba y aprueba la conexión. La conexión por sí misma no consume gas.
5. Autoriza el cambio a Fuji si se solicita y verifica **43113**.
6. Revisa la dirección que aparece en FriendMarket. En Configurar Fuji debe estar:

   `0x7454B16082B4ED797A052fdC01a5aBD6e5FA0051`

7. No pulses **Desplegar contrato en Fuji**. Esa función preexistente crea una instancia independiente y no se necesita para el proyecto.
8. Revisa tu saldo y Mi actividad. Si la cuenta ya se registró, no necesita volver a obtener créditos. Si es nueva, **Obtener 1.000 créditos** requiere una transacción firmada y gas de prueba.
9. Para alternar extensiones: abre tu wallet dentro de FriendMarket, pulsa **Desconectar de FriendMarket**, luego **Conectar wallet** y elige la otra. Para comparar saldos, utiliza la misma dirección.

Las transacciones confirmadas permanecen en blockchain. La lista reciente de comprobantes también se guarda en el navegador bajo las mismas claves anteriores; otro perfil o computador no necesariamente muestra esa lista local, aunque Mi actividad y los saldos se consultan en el contrato.

## 6. Completar la prueba real con tu grupo

Estas acciones están **pendientes de ejecución manual con las extensiones reales**. Utiliza un mercado nuevo dentro del mismo contrato para la prueba; no modifiques el resultado de un mercado anterior solo para probar la integración.

| Paso | Persona/cuenta | Acción y resultado esperado |
|---|---|---|
| Registro | A y B | Si aún no están registradas: obtener 1.000 créditos y esperar confirmación. Si ya lo están, conservar sus saldos actuales. |
| Crear | A | Crear una pregunta de prueba, criterio verificable, cierre a 5–10 minutos, invitar B y designar C como árbitro. Guardar ID y hash. |
| Participar | A | Aportar 100 créditos al Sí antes del cierre. El saldo de A baja 100. |
| Participar | B | Abrir el mismo enlace y aportar 100 al No antes del cierre. El saldo de B baja 100; fondo total 200. |
| Resolver | C | Después del cierre y antes de 24 horas, registrar el resultado real con justificación. C no puede participar y no necesita registrarse para arbitrar. |
| Cobrar | Ganador | Pulsar reclamar/cobrar y aprobar la transacción. Recibe 200 créditos, incluido su aporte. Segundo cobro bloqueado. |
| Verificar | Todos | Revisar estado, saldo e historial y abrir los hashes en Snowtrace. Si ambos partían en 1.000, ganador termina en 1.100 y perdedor en 900. |

Cada acción de escritura abre una aprobación independiente en Core o MetaMask. Revisa Fuji, contrato, función y **valor 0 AVAX**; solo debe cobrarse gas de testnet. Los premios son créditos internos, no tokens que debas importar a Core.

Prueba adicional: cambiar de cuenta o red debe desconectar la sesión de FriendMarket; hay que reconectar. Rechazar una solicitud debe mostrar un aviso, sin acreditar una operación inexistente. Con ambas extensiones instaladas, el botón elegido debe abrir esa extensión. No hace falta vaciar una cuenta para simular gas insuficiente: esa comprobación con la extensión real sigue pendiente.

## 7. Alertas y problemas frecuentes

- **No se detecta Core:** comprueba que está instalada en el mismo perfil de Chrome, desbloquéala y recarga. El soporte de esta entrega es para la extensión de escritorio; no se incorporó WalletConnect para Core Mobile.
- **Aparece otra dirección/saldo:** compara la dirección completa y el contrato. No se arregla desplegando otro contrato ni solicitando nuevamente créditos.
- **No puedes participar:** verifica invitación, registro, cierre, saldo y que no seas árbitro ni hayas participado ya.
- **No hay premio:** hay que esperar resolución y pertenecer al lado ganador; si un lado quedó sin aportes, el contrato cancela al resolver y permite devolución.
- **MetaMask o Core muestran una alerta:** detén la firma y revisa la causa. No desactives protecciones, no añadas excepciones ni cambies de dominio para eludirla. Core no demuestra por sí sola que la alerta anterior fuera un falso positivo.
- **Solicitar revisión a MetaMask:** si es una alerta de transacción, usa See details → Report an issue cuando esté disponible; si es del dominio o no hay botón, contacta [soporte oficial](https://support.metamask.io/configure/wallet/how-to-turn-on-security-alerts/). Incluye URL, red Fuji, contrato, repositorio y captura del aviso sin datos secretos. No se presentó un reporte en tu nombre.

## Fuentes oficiales

- [Descubrimiento de Core y EIP-6963](https://docs.core.app/docs/connect-your-dapp/detect-core/)
- [Conexión y testnet de Core Extension](https://docs.core.app/docs/connect-your-dapp/core-extension/)
- [Importar cuenta en Core](https://support.core.app/en/articles/6821877-core-extension-how-can-i-import-an-account)
- [Acceder a cuenta existente](https://support.core.app/en/articles/6078933-core-extension-how-do-i-access-my-existing-account)
