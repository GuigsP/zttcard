# Zero To Top: Card — Diagnóstico e Roadmap

> Documento inicial baseado em leitura estática do repositório. Ainda não representa validação visual em navegador nem execução de testes/build.

## Diagnóstico inicial

### O que já existe
- Aplicação React 19 + TypeScript, Vite, TanStack Start/Router e Tailwind CSS.
- Integração Supabase e rotas de autenticação, jogo, multiplayer e administração.
- Separação de lobby desktop e mobile.
- Componentes de cartas com temas/molduras por coleção.
- Áreas de álbum, banca/loja, trocas, carteira, partidas, abertura de pacotes e multiplayer.
- Economia, inventário, nível do jogador, recompensas por metas do álbum e persistência local.

### Principais oportunidades visuais
1. **Unificar a identidade visual.** O lobby desktop já usa uma direção escura e mais limpa; diversas áreas internas ainda usam o estilo arcade com bordas grossas, sombras duras e tipografia pixelada. O retrô pode continuar como personalidade, mas precisa ser aplicado com uma hierarquia e um sistema de componentes consistentes.
2. **Tratar desktop e mobile como experiências equivalentes.** Há implementações separadas para o lobby e navegação mobile própria. Precisamos comparar os fluxos e garantir consistência de marca, navegação e estados.
3. **Criar um design system.** Definir tokens de cor, tipografia, espaçamento, raios, elevação, estados de foco/hover/disabled, botões, painéis, abas, modais, badges e componentes de navegação.
4. **Priorizar as telas mais vistas.** Lobby, álbum, banca e abertura de pacotes devem receber a primeira rodada visual. Em seguida, carteira, trocas, perfil/autenticação e experiência de partida.
5. **Melhorar a apresentação das cartas.** Preservar os temas por coleção, mas revisar proporções, legibilidade, retrato, atributos, raridade e efeitos para que a carta seja sempre o elemento principal.
6. **Revisar acessibilidade e responsividade.** Contraste, tamanhos mínimos de toque, foco por teclado, redução de movimento, overflow e áreas seguras em celulares.

## Roadmap proposto

### Fase 0 — Auditoria e baseline
- [x] Mapear a estrutura principal do projeto e os fluxos de tela.
- [x] Identificar tecnologias e áreas centrais.
- [ ] Executar lint e build em ambiente local.
- [ ] Capturar telas reais em desktop e mobile e registrar problemas visuais.
- [ ] Verificar os fluxos críticos com dados reais e conta de teste.

### Fase 1 — Direção de arte e design system
- [ ] Definir direção visual: futebol colecionável premium com personalidade retrô sutil.
- [ ] Definir paleta, tipografia e tokens sem remover a identidade das coleções.
- [ ] Criar componentes-base reutilizáveis.
- [ ] Padronizar navegação, cabeçalhos, botões, painéis e modais.

### Fase 2 — Redesign do lobby
- [ ] Desktop: hierarquia do hero, acesso rápido às áreas, progresso e carreira.
- [ ] Mobile: navegação inferior, resumo de coleção e ação principal.
- [ ] Garantir que os dois layouts ofereçam os mesmos recursos e informações.

### Fase 3 — Colecionismo
- [ ] Redesenhar seleção de álbuns e páginas do álbum.
- [ ] Refinar grade, filtros, progresso, metas e recompensas.
- [ ] Revisar detalhe da carta e apresentação de raridades.
- [ ] Melhorar a banca e a clareza dos preços/recompensas.

### Fase 4 — Momentos de recompensa e economia
- [ ] Redesenhar abertura de pacotes como momento de destaque.
- [ ] Melhorar feedback de carta nova, repetida, rara e recompensa.
- [ ] Unificar carteira, saldo, loja e histórico de recompensas.

### Fase 5 — Jogo e comunidade
- [ ] Revisar tela de partida, mão de cartas, arena, placar e fim de jogo.
- [ ] Melhorar fluxo de matchmaking e multiplayer.
- [ ] Revisar trocas, salas e feedback de ações.

### Fase 6 — Qualidade e lançamento
- [ ] Testar breakpoints e dispositivos reais.
- [ ] Validar acessibilidade, performance e carregamento de imagens.
- [ ] Rodar lint, build e testes automatizados.
- [ ] Fazer regressão funcional antes de integrar as mudanças à branch principal.

## Princípios de execução

- Não reescrever sistemas funcionais apenas por preferência estética.
- Separar mudanças visuais de mudanças de regra/economia sempre que possível.
- Trabalhar em branches e entregar mudanças em etapas pequenas e revisáveis.
- Não remover o caráter retrô: refiná-lo para parecer intencional e premium.
- Não declarar uma tela concluída sem validar desktop, mobile e os principais estados de interação.

## Primeira prioridade recomendada

Começar pelo **lobby + sistema visual compartilhado**. Isso define a linguagem que será reaproveitada no álbum, banca, carteira e demais telas, evitando redesenhar cada área isoladamente.
