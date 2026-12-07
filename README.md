# Lia Studio

Estúdio de pré-produção audiovisual no navegador. Organiza roteiro, decupagem técnica,
storyboard, elenco, locações, cronograma de diárias e checklist — tudo em um só projeto,
salvo no próprio navegador.

Aplicação estática (HTML + CSS + JavaScript puro), sem build e sem dependências.

## Como abrir

```bash
cd "lia studio"
python3 -m http.server 8788
```

Depois acesse <http://127.0.0.1:8788/#preproducao>.

Também funciona aberto direto como arquivo (`index.html`), exceto o `localStorage`,
que exige http(s) em alguns navegadores.

## Rotas

| Rota | Tela |
| --- | --- |
| `#inicio` | Visão geral do projeto (progresso, prazos, próximos passos) |
| `#preproducao` | Pré-produção — abre no roteiro |
| `#preproducao/roteiro` | Cenas com status, duração, descrição e locação |
| `#preproducao/decupagem` | Tabela editável de plano, ângulo, movimento, lente e áudio |
| `#preproducao/storyboard` | Quadros visuais de cada cena |
| `#preproducao/personagens` | Elenco e vozes, com arco e referências |
| `#preproducao/locacoes` | Endereços, contatos e custos |
| `#preproducao/cronograma` | Diárias com data, locação e cenas |
| `#preproducao/checklist` | Pendências por fase da produção |
| `#producao` | Acompanhamento das diárias |
| `#posproducao` | Módulo de pós (em preparação) |

## O que dá para fazer

- Criar vários projetos (o projeto ativo aparece na barra lateral).
- Criar, editar, duplicar, reordenar e excluir cenas; avançar status com um clique.
- Decupar cada cena direto na tabela (salva ao sair do campo).
- Montar o storyboard com ícones por quadro.
- Cadastrar personagens e locações, ligando-os às cenas.
- Distribuir cenas entre diárias e remanejar com um select.
- Checklist por fase, com progresso.
- Exportar o pacote completo em **Markdown** ou **JSON**.
- Tudo persistido em `localStorage` (chave `lia-studio.v1`).

## Estrutura

```
index.html   shell da aplicação
styles.css   design system (tema escuro, responsivo)
app.js       estado, rotas, telas, modais e exportação
```

## Deploy no painel

O servidor publica sites estáticos sem `package.json` copiando a raiz do repositório.
Depois de versionado:

```bash
git remote add origin git@github.com:donclaudito/lia-studio.git
git push -u origin main
```

E, no painel de apps do servidor, informe a URL do repositório como `lia-studio`.
O app fica em `http://2.24.95.157:8088/lia-studio/`.
