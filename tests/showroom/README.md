# Testes do Showroom 3D

`smoke.mjs` abre `public/showroom-3d.html` num Chromium sem interface e verifica todas as tipologias:

- erros de JavaScript;
- peças fora do vão em 7 pontos da abertura (de fechado a totalmente aberto), com e sem bandeira e contramarco;
- peças móveis que deixaram de se mover;
- troca de vistas e captura da proposta.

```bash
npx playwright install chromium
node tests/showroom/smoke.mjs
```

O teste usa o parâmetro `?debug=1`, que expõe `window.__showroom` só para testes. Ele precisa de internet para baixar o Three.js da CDN.
