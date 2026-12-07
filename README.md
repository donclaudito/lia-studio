# Lia Studio

Estúdio de pré-produção audiovisual no navegador. Organiza episódios, roteiro, decupagem
técnica, storyboard, elenco, locações, cronograma de diárias e checklist — tudo em um só
projeto, salvo no próprio navegador.

Aplicação estática (HTML + CSS + JavaScript puro), sem build e sem dependências.
Instalável como PWA (ícone próprio no desktop).

## Como abrir

```bash
cd "lia studio"
python3 -m http.server 8788
```

Depois acesse <http://127.0.0.1:8788/#preproducao>.

Também funciona aberto direto como arquivo (`index.html`), exceto o `localStorage`,
que exige http(s) em alguns navegadores.

### Windows: abrir sem instalar nada

Baixe o zip, descompacte e dê dois cliques em **`Abrir-Lia-Studio.bat`**.
Ele sobe um servidor local com o próprio PowerShell (sem instalar Python/Node),
abre o navegador em `http://127.0.0.1:8788/#episodio` e serve o app com os MIME
types corretos (inclusive para instalar como PWA). Feche a janela para encerrar.

## Rotas

| Rota | Tela |
| --- | --- |
| `#inicio` | Visão geral do projeto (progresso, prazos, próximos passos) |
| `#episodio` | Episódios da série, com status, cenas e progresso |
| `#personagem` | Personagens com cenas, duração e episódios em que aparecem |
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
- Dividir o projeto em episódios, cada um com status, prazo e suas cenas.
- Página de personagens com as cenas, a duração e os episódios de cada um.
- **DNA do personagem**: descrição visual fixa (identidade) que pode ser **travada** para não mudar entre cenas/episódios, com botão para copiar o DNA.
- Criar, editar, duplicar, reordenar e excluir cenas; avançar status com um clique.
- Decupar cada cena direto na tabela (salva ao sair do campo).
- Montar o storyboard com ícones por quadro.
- Cadastrar personagens e locações, ligando-os às cenas.
- Distribuir cenas entre diárias e remanejar com um select.
- Checklist por fase, com progresso.
- Exportar o pacote completo em **Markdown** ou **JSON**.
- Tudo persistido em `localStorage` (chave `lia-studio.v1`).

## DNA do personagem

Cada personagem tem um campo **DNA visual** — a descrição fixa usada para mantê-lo
igual em todas as cenas e episódios (ex.: “mulher, 62 anos, pele morena, coque grisalho,
camisa floral azul”). Ao marcar **Travar DNA**, o campo fica bloqueado: para editar,
é preciso destravar (o ícone de cadeado no cartão mostra o estado). O botão de copiar
leva o DNA pronto para usar em prompts de geração de imagem.

## Instalar no desktop (PWA)

Com o app aberto em `https://apps.clauorenstein.cloud/lia-studio/` (ou em `localhost`):

1. No Chrome/Edge, clique no ícone de **instalar** na barra de endereços
   (ou menu ⋮ → *Instalar Lia Studio*).
2. O ícone **Lia Studio** é criado no desktop / menu de aplicativos e abre em janela própria.

O `manifest.json` define nome, ícones (192, 512 e maskable) e atalhos para
pré-produção e visão geral. O `sw.js` guarda a casca do app em cache para funcionar offline.

## Estrutura

```
index.html            shell da aplicação
styles.css            design system (tema escuro, responsivo)
app.js                estado, rotas, telas, modais e exportação
manifest.json  metadados da PWA
sw.js                 service worker (cache / offline)
icon-*.png            ícones do app (192, 512, maskable, 180)
tools/gerar-icones.py gerador dos ícones, sem dependências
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
