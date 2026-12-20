# Vortex

Editor de design para Android, no estilo Canva: posts, stories, flyers, cartões, convites, banners e apresentações, direto no celular, sem assinatura.

**Baixar:** na aba [Releases](../../releases/latest), baixe o arquivo `Vortex-x.y.z.apk` e instale no celular.

## Recursos (versão 1.0)

- **Tamanhos prontos**: Instagram (quadrado, retrato, story), YouTube, Facebook, LinkedIn, A4, A5, cartão de visita, convite, banner 60×90, apresentação 16:9 e tamanho personalizado em px, cm, mm ou polegadas (300 dpi).
- **Modelos**: promoção, imóvel à venda, aviso, citação, convite e evento.
- **Texto**: 15 fontes embutidas e importação de fontes próprias (.ttf/.otf), tamanho, cor, negrito, itálico, sublinhado, riscado, alinhamento, maiúsculas/minúsculas, espaçamento entre letras e linhas, e efeitos (sombra, elevação, neon, contorno, vazado, eco, fundo, marca-texto).
- **Elementos**: 12 formas, 4 tipos de linha, mais de 1.500 ícones com busca em português e QR Code.
- **Fotos**: imagens do celular (guardadas em "Meus uploads") e banco de imagens gratuitas (Openverse, Creative Commons). Também dá para substituir, cortar, recortar em forma (círculo, coração, estrela, hexágono, arco…), aplicar 9 filtros e ajustar brilho, contraste, saturação, vivacidade, matiz, desfoque, granulado e pixelado.
- **Fundo**: cor sólida, 12 degradês com ângulo ajustável, imagem de fundo ou transparente.
- **Edição**: mover, girar, espelhar, redimensionar, alinhamento magnético com guias, alinhar e distribuir, transparência, borda, cantos arredondados, sombra, duplicar, bloquear, ocultar, agrupar/desagrupar, seleção múltipla, camadas e desfazer/refazer.
- **Páginas**: várias páginas por design, com opções de duplicar, reordenar e excluir.
- **Exportar**: PNG (inclusive com fundo transparente), JPG e PDF com várias páginas, em 0,5×, 1× e 2×. O arquivo pode ser salvo em Documentos/Vortex ou compartilhado (WhatsApp, Drive etc.).
- **Navegação**: pinça para dar zoom e arrastar para mover a tela. Os designs são salvos automaticamente.

## Privacidade

O Vortex funciona offline e guarda seus designs só no aparelho. Não tem cadastro, anúncios, rastreamento nem coleta de dados. A internet só é usada quando você busca imagens no banco de imagens (Openverse).

## Tecnologia

Fabric.js + Vite, empacotado com Capacitor. O APK é gerado automaticamente pelo GitHub Actions a cada atualização.

```bash
npm install
npm run dev          # testar no navegador
npm run sync         # gerar e copiar para o projeto Android
```

## Créditos e licenças

- [Fabric.js](https://fabricjs.com) — MIT
- Ícones [Lucide](https://lucide.dev) — ISC
- Fontes via [Fontsource](https://fontsource.org) / Google Fonts — SIL Open Font License
- [jsPDF](https://github.com/parallax/jsPDF), [node-qrcode](https://github.com/soldair/node-qrcode), [Capacitor](https://capacitorjs.com) — MIT
- As imagens do banco de imagens são Creative Commons de seus autores; o crédito de cada uma aparece no app (Forma › crédito).

Vortex não tem relação com o Canva.

---

Feito por Lohan Lilson S. Lopes · lohanlilson@gmail.com · Licença MIT
