# Pruebas ejecutadas y límites

**Actualización 29/11/2026:** consulta [Core: verificación actual](CORE_VERIFICACION.md). Las 14 pruebas de esta revisión original se ejecutaron nuevamente junto a 11 de billeteras: 25 aprobadas. El contrato del proyecto ya está desplegado; no repetir el despliegue mencionado en el protocolo histórico de abajo.

Entorno: Node 24.22.3, npm 11.19.1, Solidity 0.8.30, OpenZeppelin 5.4.0, Ganache 7.9.2, EVM Shanghai. Se compiló el contrato optimizado con viaIR. El adaptador de frontend se ejecuta con ethers 6.16.0 sobre la misma EVM local.

Comandos: `npm run compile`, `npm test`, `npm run build`, `npm run check:fuji`. Resultado automatizado: **14 pruebas aprobadas, 0 fallidas**. La salida se reproduce ejecutando `npm test`. Es una ejecución local, no un hash público de Fuji.

| # | Escenario | Resultado |
|---|---|---|
| 1 | Faucet único y conservación contable | Aprobado |
| 2 | IDs, permisos, invitaciones y validación de creación | Aprobado |
| 3 | Aportes variables de tres usuarios, pools y eventos | Aprobado |
| 4 | Rechazo a árbitro, no invitado, repetición, cero y saldo insuficiente | Aprobado |
| 5 | Frontera exacta de cierre, resolución anticipada/no autorizada y terminalidad | Aprobado |
| 6 | Reparto 250/750, pérdida y doble cobro | Aprobado |
| 7 | Mercado vacío y alternativa ganadora vacía: cancelación/reembolso | Aprobado |
| 8 | Creador no cancela con fondos; árbitro cancela tras cierre; devolución única | Aprobado |
| 9 | Cierre + 86.399 s vs 86.400 s; árbitro expirado y cancelación pública | Aprobado |
| 10 | Redondeo independiente del orden, quema residual e invariante | Aprobado |
| 11 | Correspondencia contrato/adaptador: pools, saldo, reclamo, posición e historial | Aprobado |
| 12 | Rechazo de depósito AVAX y dirección sin contrato | Aprobado |
| 13 | Paginación, porcentaje sin aportes y dirección en enlace compartido | Aprobado |
| 14 | Cancelación vacía, estado terminal e ID inexistente | Aprobado |

Las operaciones válidas se minan en la EVM local; los rechazos se comprueban mayoritariamente mediante `staticCall`, que ejecuta las validaciones sin minar una transacción fallida. No se falsea tiempo en Fuji: los saltos de reloj se usan solo en Ganache.

## Revisión de interfaz

Se comprobó en navegador: carga de portada; distinción de ejemplos; categoría Economía; búsqueda Chile; detalle y barras; configuración; rechazo de dirección inválida; aviso al no tener MetaMask; actividad sin wallet con saldo no inventado. Se inspeccionó el diseño y el detalle en un iframe de 390 px y se probó menú/categoría móvil. No equivale a prueba en teléfono físico o wallet móvil.

El build de Vite es exitoso. Un error de sintaxis JSX detectado por el primer build fue corregido y el build volvió a ejecutarse con éxito. No se observaron errores propios de la aplicación en la revisión; el navegador mostró mensajes de una extensión ajena a FriendMarket.

## Comprobación pública

La consulta de solo lectura al RPC oficial respondió con chain ID 43113 y bloque 61645991 durante esta sesión. No se desplegó un contrato ni se firmaron transacciones en Fuji. La disponibilidad futura del RPC no se garantiza por esa comprobación.

## Pendiente de aceptación en Fuji

Con Core o MetaMask y cuentas del grupo: usar el contrato existente, registrar si corresponde, crear, aportar con A/B, resolver con C y cobrar con el ganador desde la URL publicada. Comparar montos y eventos en Snowtrace. Probar cambio de cuenta/red, cancelación de firma y gas insuficiente con la extensión real. Verificar el código fuente en el explorador si la pauta lo exige. No se realizó auditoría, fuzzing exhaustivo ni pruebas de carga.
