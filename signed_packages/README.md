# Paquetes Firmados Multi-Agente (`Ed25519` + Hash Canónico AST + `nokyma.policy.json`)

Demostración ejecutable del registro criptográfico Zero-Trust de paquetes Nokyma, pensado para que agentes IA importen librerías de terceros con garantías matemáticas contra ataques *supply-chain*:

1. **Firma Asimétrica `Ed25519` (RFC 8032) sin Secretos Compartidos:** el autor firma [`vendor/pure_pricing/nokyma.pkg.json`](vendor/pure_pricing/nokyma.pkg.json) con su semilla privada; los consumidores verifican usando únicamente `pubkey`.
2. **Hash Canónico del AST (`ast_sha256`):** calculado sobre el árbol sintáctico normalizado (inmune a comentarios `//`, `///` o cambios de formato, pero sensible a cualquier cambio semántico en código o contratos).
3. **Techo Declarativo de Capacidades (`nokyma.policy.json`):** antes de compilar [`app/main.nk`](app/main.nk), `nokymac` verifica que cada `import` externo cumpla su `pubkey` y su techo `allow_caps` (`["PURE_COMPUTATION"]` bloquea en tiempo de carga cualquier intento de abrir red, disco o variables de entorno).

## Comandos Ejecutables

```bash
# 1. Verificar el paquete externo directamente
nokymac pkg verify signed_packages/vendor/pure_pricing/lib.nk \
  --pubkey 3e2cd4aa5223550db51d912e0d840ce5aea32b3fee112cec881ffdd18e0b571c \
  --allow-caps PURE_COMPUTATION

# 2. Ejecutar la aplicación (aplica automáticamente app/nokyma.policy.json)
nokymac run signed_packages/app/main.nk

# 3. Compilar la aplicación auditada a binario nativo ELF (-O3)
nokymac build --native -o /tmp/cotizador_seguro signed_packages/app/main.nk
/tmp/cotizador_seguro
```
