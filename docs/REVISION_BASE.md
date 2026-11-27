# Revisión del material disponible

Se recuperaron y leyeron íntegramente:

- `Guia_proyecto_final_Blockchain_FriendMarket.pdf`: 10 páginas, guía educativa previa; indica expresamente que no revisó GUIA.md.
- `FriendMarket_codigo_base.zip`: contiene únicamente `index.html`, `contracts/FriendMarket.sol` y `README.md` (más la carpeta contracts). Se revisaron todos los archivos.
- Contexto de conversaciones previas: idea de apuestas internas entre amigos, créditos ficticios, Fuji, árbitro, entrega por video, repositorio y demo públicos.

No apareció `GUIA.md` en las búsquedas ni dentro del ZIP. No se inventaron requisitos adicionales. El PDF es un antecedente educativo, no una pauta docente oficial.

| Hallazgo en el original | Cambio realizado |
|---|---|
| STAKE fijo de 100 y premio por cantidad de ganadores | Montos elegibles por usuario y premio proporcional al aporte ganador |
| ABI manual en HTML | ABI y bytecode generados con el compilador |
| Dirección sin configurar y dependencia CDN de ethers | Asistente de despliegue desde MetaMask y dependencias empaquetadas |
| Diseño de formularios secuenciales | React con tarjetas, categorías, búsqueda, panel e historial |
| Sin pruebas EVM incluidas | 14 escenarios automatizados con Ganache y adaptador real |
| Redondeo residual no contabilizado explícitamente | Fondo restante, totalBurned y evento al completar cobros |
| Sin estado completo de entrega | Documentación que distingue compilación, prueba local y Fuji pendiente |
| Sin evidencia de resolución | Nota pública de resolución/cancelación |
| Sin enlace de mercado | Enlace con dirección e ID para evitar usar distintos contratos |
| Sin historial recuperable en UI | IDs por usuario y bloque de participación para consulta de evento |
| Botones generales que permanecían habilitados | Habilitación según rol, estado, invitación y saldo; siempre valida el contrato |

Se conservaron invitaciones, faucet una vez por dirección, exclusión del árbitro, cierre, plazo de 24 horas, devoluciones si falta un lado, y créditos separados de AVAX. Se agregó cancelación por árbitro de eventos ambiguos tras el cierre y por creador únicamente si no hay aportes. Es una decisión de diseño de esta versión, no una exigencia atribuida al profesor.

No se observó evidencia de despliegue en el código original. Ninguna dirección o transacción anterior se asumió existente. La versión nueva cambia la ABI y requiere un nuevo despliegue; no apunta al contrato original.
