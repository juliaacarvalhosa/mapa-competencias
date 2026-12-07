# Sitemap — Mapa de Competências

Este documento descreve as rotas HTTP e a navegação funcional identificadas no projeto. O mapa principal é uma aplicação de página única: catálogos, detalhes e filtros são exibidos na mesma rota por meio de parâmetros de consulta.

## Rotas HTTP

| Caminho | Tipo | Descrição |
| --- | --- | --- |
| `/` | Página | Mapa completo de competências, matérias-primas e aplicações. |
| `/fluxo/` | Página | Busca e comparação de setores por competências e matérias-primas. |
| `/mapa/feedback/` | API (POST) | Registra contribuição/feedback sobre um item do mapa. |
| `/mapa/cards/edit/` | API (POST) | Adiciona, edita ou remove cards e contatos do mapa. |
| `/sw.js` | Recurso PWA | Service worker da aplicação. |
| `/health/` | Verificação | Retorna o estado de saúde do serviço. |

## Navegação do mapa principal (`/`)

- **Início** — visão geral e atalhos para as categorias.
- **Matérias-primas** — catálogo de insumos e detalhes relacionados.
- **Competências** — navegação por eixos e competências técnicas.
- **Aplicações / Setores** — catálogo de setores e detalhes relacionados.
- **Gerar QR Code** — diálogo com QR Code e link para abrir o mapa.
- **Contato** — diretório da gerência e dos pesquisadores-chefes.
- **Edição de cards** — ações de adicionar/editar disponíveis nos cards.

### Parâmetros de consulta na rota principal

| Padrão | Conteúdo exibido |
| --- | --- |
| `/?entrada=material` | Catálogo de matérias-primas. |
| `/?entrada=competence` | Catálogo de eixos de competência. |
| `/?entrada=sector` | Catálogo de aplicações/setores. |
| `/?eixo={letra}` | Eixo de competências selecionado (por exemplo, `/?eixo=A`). |
| `/?competencia={código}` | Detalhe de uma competência (por exemplo, `/?competencia=A1`). |
| `/?materia={índice}` | Detalhe da matéria-prima pelo índice no catálogo. |
| `/?setor={índice}` | Detalhe do setor pelo índice no catálogo. |

Os índices de matérias-primas e setores dependem dos dados carregados; itens podem ser adicionados ou atualizados pela própria aplicação.

## Fontes da estrutura

Rotas conferidas em `config/urls.py`; páginas e navegação conferidas em `mapa/templates/mapa/` e `mapa/static/mapa/js/app.js`.
