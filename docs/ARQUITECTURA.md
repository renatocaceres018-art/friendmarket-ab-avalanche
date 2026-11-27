# Arquitectura y reglas de confianza

## Explicación sencilla

FriendMarket es un libro común de predicciones. Cada wallet tiene créditos gratuitos. Al participar, parte de su saldo disponible se bloquea contablemente. El resultado lo informa una persona elegida antes de comenzar. El contrato aplica la fórmula de reparto; ninguna persona administra manualmente los saldos.

Una base tradicional puede ser más barata y sencilla cuando todos confían en su administrador. Blockchain aporta reglas ejecutables y un historial verificable por terceros; no convierte una afirmación externa en verdad ni hace privados los datos.

## Componentes y límites

| Componente | Función | Confianza/dependencia |
|---|---|---|
| React/Vite | Interfaz en español, formularios, categorías, lectura y firma | Hosting y código de la web |
| ethers v6 | Codificación ABI, llamadas, proveedores y recibos | Biblioteca y RPC elegido |
| MetaMask | Custodia local de claves y firma | Seguridad de wallet y usuario |
| RPC Fuji | Acceso HTTP a la blockchain | Disponibilidad y respuestas del proveedor |
| FriendMarket.sol | Reglas, invitaciones, saldos y liquidación | Bytecode y consenso de Fuji |
| Árbitro | Comunica el resultado/evidencia | Honestidad y disponibilidad humana |
| Snowtrace | Visualización de transacciones | Indexación externa; no ejecuta reglas |

```mermaid
flowchart TD
  Web["Interfaz React"] -->|Lectura sin firma| RPC["RPC público Fuji"]
  Web -->|Solicitud ABI| Wallet["MetaMask"]
  Wallet -->|Firma y gas| RPC
  RPC --> Contract["Contrato inmutable"]
  Fact["Evidencia del evento"] --> Ref["Árbitro"]
  Ref --> Wallet
  Contract --> Data["Saldos, mercados y eventos"]
  Data --> Explorer["Explorador Fuji"]
```

## Qué se registra

Por mercado: ID incremental, creador, árbitro, pregunta, criterios, categoría, fecha Unix de cierre, estado, resultado, pools Sí/No, fondo restante, aporte ganador ya reclamado y justificación de resolución/cancelación. Por participante: monto, lado, estado de cobro y bloque de participación. Por wallet: registro, créditos e IDs del historial. Las invitaciones son un mapping de permisos.

Los eventos `Registered`, `MarketCreated`, `Participated`, `Resolved`, `Cancelled`, `Claimed` y `RoundingBurned` permiten reconstruir acciones y consultar sus recibos. La interfaz obtiene el hash de una participación buscando su evento en el bloque registrado; no escanea toda la red desde su origen.

La identidad de la wallet es una dirección, no un nombre ni una persona única. `private` en Solidity limita el acceso desde otros contratos, pero no vuelve secreto el almacenamiento. Nunca poner información confidencial en preguntas o notas.

## Máquina de estados

```mermaid
stateDiagram-v2
  [*] --> Abierto
  Abierto --> Pendiente: timestamp alcanza cierre
  Abierto --> Cancelado: creador, fondo vacío
  Pendiente --> Resuelto: árbitro, dos lados con aportes, antes de 24 h
  Pendiente --> Cancelado: árbitro anula o alternativa vacía
  Pendiente --> Cancelado: cualquiera tras 24 h
  Resuelto --> Cobros: ganadores reclaman
  Cancelado --> Devoluciones: participantes reclaman
```

`Pendiente` es un estado derivado de tiempo: el enum sigue siendo Open hasta una transacción de resolución/cancelación. Ningún temporizador modifica el contrato. El frontend estima el tiempo a partir del último bloque y tiempo transcurrido localmente; el timestamp de la transacción es la autoridad final.

## Fórmula y conservación

Sea Y el total al Sí, N al No, T=Y+N, W el total de la alternativa ganadora y s el aporte individual ganador:

`cobro = floor(s × T / W)`.

El cobro incluye el capital ficticio aportado. OpenZeppelin `Math.mulDiv` calcula el cociente con precisión intermedia completa y redondea hacia abajo. Con ambas alternativas financiadas W es positivo. Si falta alguna, el contrato cancela, evitando división por cero y mercados sin ganadores.

Ejemplo: A Sí=100, B Sí=300, C No=600. Si gana Sí, W=400 y T=1.000: A=250, B=750. Con saldo inicial de 1.000 cada uno, finales A=1.150, B=1.450 y C=400.

Ejemplo de redondeo: A Sí=1, B Sí=2 y C No=1. T=4, W=3. Cobros A=floor(4/3)=1 y B=floor(8/3)=2. Un crédito queda residual; tras cobrar ambos se incrementa totalBurned en 1 y totalLocked disminuye a 0. El orden de cobro no entrega un premio extra al último.

Invariante para las wallets registradas:

`Σ créditos disponibles + totalLocked + totalBurned = totalIssued`.

En cancelación se devuelve exactamente s; no hay redondeo. Si alguien no reclama, su monto correspondiente permanece bloqueado. No existe confiscación administrativa ni vencimiento de reclamos.

## Seguridad

- Registro una vez por dirección, marcado antes de emitir créditos; no hay emisión de premios extra.
- Una posición por wallet/mercado; impide cambiar de lado o aportar una segunda vez.
- Validaciones de saldo, invitados, permisos, límites de texto y cierre dentro del contrato.
- Árbitro inmutable, excluido de participar con esa misma dirección.
- Estado terminal inmutable: no resolver dos veces ni reabrir mercados.
- Patrón comprobar y luego actualizar: se marca `claimed` y se actualizan fondos y saldos en una transacción atómica.
- No hay llamadas externas, callbacks ni transferencias. No se agrega ReentrancyGuard porque no existe una llamada que entregue control a otro contrato. Si en el futuro se incorporan tokens, esta conclusión deja de aplicar.
- Funciones no payable; no hay receive/fallback para depósitos. AVAX forzado por mecanismos EVM no crea créditos y no es recuperable por esta lógica.
- No hay owner, claves administrativas, actualización ni retiro de fondos.
- El navegador comprueba chain ID antes de escribir y compara el hash del bytecode del contrato seleccionado con el artefacto compilado.
- El frontend lee saldos, mercados y posiciones en un mismo bloque. No acredita saldos antes de un recibo confirmado.

## Riesgos no eliminados

Un árbitro puede mentir, cancelar injustificadamente o controlar otra wallet participante. Las invitaciones solo limitan acceso; no prueban personas únicas y no hay defensa Sybil completa. El creador puede definir condiciones confusas: se requiere acordarlas. Un RPC o hosting caído impide acceso mediante esa interfaz, aunque el contrato puede seguir disponible. Errores de software, pérdida de claves y cambios de infraestructura de testnet son posibles. El código no fue auditado independientemente.

No hay trading, cuotas financieras, AMM, token negociable, depósitos, retiros monetarios, protección de privacidad ni resolución de disputas. No se debe extrapolar esta prueba académica a una plataforma con dinero real.

## Escalabilidad y mejoras

Múltiples mercados comparten un contrato. Las operaciones de aportar y reclamar son O(1); crear itera hasta 20 invitados. Historial y mercados se paginan de 12 elementos. Búsqueda/categorías filtran la página visible; un indexador de eventos permitiría búsqueda global y filtros por invitación a gran escala. Otras mejoras: quorum de árbitros, apelaciones, plazos configurables, seguimiento de disponibilidad RPC y pruebas de propiedades con herramientas de fuzzing dedicadas.
