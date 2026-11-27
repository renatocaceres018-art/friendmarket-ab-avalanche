# Video y defensa de FriendMarket

## Preparación

Duración sugerida: 90 segundos; confirmar con GUIA.md. El PDF anterior propuso 3–4 minutos, también sujeto a confirmación. No hay evidencia disponible para atribuir ninguna duración al profesor.

Graba después de desplegar y comprobar el flujo en Fuji. Prepara un mercado auténtico ya cerrado para no gastar el video esperando. Muestra cuentas A/B y C árbitro sin mostrar claves, frase de recuperación ni datos personales. Usa grabación de pantalla gratuita (por ejemplo, herramienta del sistema). Puedes cortar esperas; identifica las transacciones de cada segmento y no presentes ejemplos de portada como mercados on-chain.

| Tiempo | Pantalla | Narración sugerida |
|---|---|---|
| 0–12 s | Inicio y mercado real | «FriendMarket convierte las predicciones de amigos en acuerdos con reglas verificables. Usamos créditos ficticios, sin dinero real». |
| 12–25 s | Detalle: criterios, cierre, árbitro e invitados | «El creador define una pregunta, su fuente de resultado, el plazo y un árbitro. Solo las wallets invitadas participan». |
| 25–42 s | Aporte de A y B; mostrar recibos | «Cada usuario firma desde MetaMask. El contrato descuenta créditos y bloquea el aporte. Estos porcentajes representan créditos, no probabilidades». |
| 42–57 s | Mercado cerrado; cuenta C resuelve | «El árbitro no puede participar. Tras el cierre registra el resultado y su evidencia; el contrato verifica su permiso». |
| 57–70 s | Cuenta A cobra; saldo actualizado | «Si A aportó 100 al Sí y B 300 al No, y gana Sí, A cobra 400. El cobro incluye su aporte y no puede repetirse». |
| 70–82 s | Snowtrace: hash, Success, evento | «Esta es la transacción real en Avalanche Fuji. El registro coincide con lo que muestra la aplicación». |
| 82–90 s | URL y GitHub reales | «La web y el código son accesibles. La limitación principal es la confianza en el árbitro; una mejora sería resolver disputas con varios validadores». |

Para una versión de 3 minutos: agrega 30 s sobre arquitectura, 30 s sobre devolución por ausencia del árbitro y 30 s para probar un permiso rechazado. No cambies el guion definitivo sin revisar la duración docente.

## Preguntas probables y respuestas

**1. ¿Qué problema resuelve?** Un registro compartido de reglas, aportes y reparto sin que un amigo lleve y modifique manualmente las cuentas.

**2. ¿Por qué Blockchain y no una base de datos?** Permite que cada usuario autorice sus acciones y que terceros verifiquen las mismas reglas. Si todos confían en un administrador, una base de datos puede ser más eficiente.

**3. ¿Qué queda descentralizado?** Ejecución del contrato y registro replicado en Fuji. La web, el RPC usado y el árbitro siguen siendo dependencias con componentes centralizados.

**4. ¿Quién determina la verdad?** El árbitro, un oráculo humano. El contrato verifica que firme la dirección autorizada; no comprueba la verdad del partido, entrega o precio.

**5. ¿Qué impide que el árbitro haga trampa?** Su propia wallet no puede apostar y las reglas son públicas. Aun así puede mentir o usar otra wallet. Se reconoce esa limitación y se propone quorum/impugnación.

**6. ¿Qué es una wallet?** Software para administrar claves y firmar. La dirección pública identifica la cuenta; la clave privada autoriza. La aplicación nunca recibe la clave.

**7. ¿Qué es el gas?** Una medida del trabajo ejecutado. Se paga comisión en AVAX de testnet al cambiar el estado; los créditos del juego son un saldo distinto.

**8. ¿Qué es el hash de transacción?** Un identificador criptográfico de una transacción que permite localizar su estado, emisor, destino, bloque y logs en el explorador.

**9. ¿Los créditos son tokens?** Son unidades internas en un mapping, sin estándar ERC-20, transferencias o canje. La wallet no los muestra como token; la app consulta el contrato.

**10. ¿Cómo se reparte?** Cobro=floor(aporte individual ganador × fondo total / fondo del lado ganador). Con 100 y 300 al Sí, 600 al No, si gana Sí, cobran 250 y 750.

**11. ¿Eso es utilidad neta?** No: el cobro contiene el aporte. Para A, 250−100=150 de ganancia ficticia; para B, 750−300=450.

**12. ¿Qué ocurre con el redondeo?** Se redondea hacia abajo a enteros. Al reclamar el último ganador, el residuo se elimina y contabiliza como totalBurned. El último no recibe una ventaja.

**13. ¿Qué pasa si nadie gana?** Si falta un lado, se cancela al resolver y se devuelve todo. También funciona si no hubo participantes.

**14. ¿Qué pasa si desaparece el árbitro?** Desde 24 horas después del cierre cualquiera puede activar una cancelación. Cada participante reclama su devolución. La cadena no envía una tarea automática por reloj.

**15. ¿Puedo cobrar dos veces?** No. El contrato marca la posición como reclamada antes de acreditar el saldo; la segunda llamada no tiene monto cobrable.

**16. ¿Qué impide entrar tarde?** `block.timestamp < closesAt` dentro del contrato. El reloj del navegador es informativo y no controla la validación.

**17. ¿Son privadas las predicciones?** No. Las invitaciones limitan participación, no lectura. Las direcciones son seudónimas y los datos quedan públicos.

**18. ¿Se puede obtener crédito infinito creando wallets?** El faucet se limita por dirección, no por persona. Existe riesgo Sybil; las invitaciones ayudan a delimitar grupos pero no prueban identidad.

**19. ¿Cómo verificaron la aplicación?** 14 escenarios EVM locales, incluyendo lecturas del adaptador utilizado por React, más revisión visual/interactiva. La aceptación en Fuji debe demostrarse separadamente con hashes reales.

**20. ¿Qué pasa si se cae la web?** El contrato no desaparece por ello. Puede usarse otra copia de la interfaz o un cliente compatible con su ABI. El acceso por el RPC escogido sí puede fallar.

**21. ¿Por qué OpenZeppelin?** Se usa Math.mulDiv para la operación proporcional con precisión completa. No se agregan librerías de tokens o roles que la arquitectura no necesita.

**22. ¿Por qué no hay ReentrancyGuard?** Este contrato solo actualiza almacenamiento y emite eventos: no transfiere activos ni llama a contratos externos. Si se añadieran transferencias, habría que reevaluar reentrancia.

**23. ¿Qué cambiarían en una siguiente versión?** Oráculo con quorum y apelación, indexación global de eventos, mejor descubrimiento de invitaciones y pruebas de propiedades más amplias.

**24. ¿Qué no está terminado?** Según el registro de esta entrega, despliegue firmado en Fuji, GitHub autenticado, video real y verificación contra GUIA.md. Actualizar esta respuesta cuando se completen, siempre con evidencia.
