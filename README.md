# App financeiro do eletricista

Controle financeiro simples, feito para o celular, para um eletricista autônomo que presta serviço terceirizado (energia solar e ar-condicionado). Substitui uma planilha que ele preenchia todo dia.

> **Status:** versão funcionando em [`app/`](app): serviços, gastos avulsos, contratantes, itens, relatórios (ano e mês), ajustes e backup com lembrete.

## O problema

Ele cadastra cada serviço que faz e quer saber quanto realmente lucrou: o que cobrou, o que gastou com ferramenta, ajudante e carro, e quanto ainda tem a receber. Usa só no celular, sozinho. Planilha no celular é ruim de preencher.

## A solução

Um **PWA** (app instalável pelo navegador) gratuito, que funciona offline e guarda os dados no próprio aparelho.

- HTML, CSS e JavaScript, sem servidor
- Banco **IndexedDB** (com a biblioteca Dexie)
- Hospedagem gratuita no GitHub Pages
- Backup manual: exportar e importar um arquivo

## Telas

O protótipo visual fica no canvas do Claude (não está neste repositório). O app segue esse protótipo, com estilo de banco digital (azul-marinho e âmbar).

Abas da barra de baixo: **Início**, **Serviços**, **Gastos**, **Relatório** e **Ajustes**. Os relatórios (ano e mês) mostram também os itens instalados no período. Telas sem aba: novo/editar serviço, detalhe, novo/editar gasto, contratantes, itens dos serviços.

## Como o lucro é calculado

- **Ganho por km** = valor recebido por km × km rodado (definido em cada serviço). O km não entra como gasolina.
- **Bruto do serviço** = valor cobrado + ganho por km.
- **Lucro do serviço** = bruto − gasto extra − ajudante (os dois aparecem separados, para saber quanto pagar ao ajudante em cada serviço).
- **Carro**, **Combustível** e **Ferramenta** são gastos avulsos (data, tipo, valor, descrição), sem ligação com serviço.
- **Lucro do mês/ano** = soma do lucro dos serviços − gastos avulsos.

## Estrutura do código

```
app/
├── index.html
├── sw.js, manifest.webmanifest   (offline e instalação)
├── css/
│   ├── base.css         cores, tipografia, layout geral
│   ├── componentes.css  cartões, destaque azul, botões, selos
│   ├── formularios.css  campos, passo a passo, chave liga/desliga
│   ├── listas.css       listas, chips, filtros, itens
│   ├── navegacao.css    barra de abas flutuante, cabeçalhos, aviso
│   ├── folha.css        janelas que sobem de baixo (sheets)
│   └── relatorio.css    gráfico e barras dos relatórios
└── js/
    ├── main.js          rotas (#/...) e inicialização
    ├── db.js            banco (Dexie) e versões do esquema
    ├── migracao.js      conversão dos dados antigos
    ├── backup.js        exportar e importar
    ├── calc.js          contas de um serviço
    ├── resumos.js       totais por mês, ano e tipo
    ├── fmt.js           dinheiro, datas, textos
    ├── ui.js            estado e utilitários de tela
    ├── icones.js        ícones
    ├── componentes.js   peças de HTML reaproveitadas
    ├── folha.js         janela inferior
    ├── seletores.js     janelas de escolha (empresa, tipo, itens)
    ├── navegacao.js     barra de abas
    └── telas/           uma tela por arquivo
```

## Modelo de dados

Coleções: **contratantes**, **serviços**, **gastos** (avulsos), **itens** (catálogo) e **config**. Itens instalados e os gastos do serviço (extra, ajudante) ficam dentro do serviço. Lucro, bruto e totais nunca são gravados: são calculados. Dados da versão anterior (ferramenta, carro e combustível por serviço) viram gastos avulsos, cada um no seu tipo, na data do serviço, sem mudar o lucro do mês.

## Decisões

- **PWA em vez de app nativo (Flutter):** zero custo, sem loja de aplicativos, atualização instantânea.
- **IndexedDB em vez de SQLite:** nativo do navegador, sem dependência extra.
- **Contratante separado do nome do serviço:** ele trabalha para empresas, mas chama cada serviço pelo nome da casa do cliente.
- **Valores em centavos (inteiros)** para evitar erro de arredondamento.

## Rodar o app

O app é só arquivos estáticos, sem build. Na pasta `app/`:

```
python3 -m http.server 8000
```

e abra `http://localhost:8000`. (Precisa de servidor porque usa módulos JavaScript e service worker.) Os dados ficam no IndexedDB do navegador.

## Próximos passos

- [x] Esqueleto do PWA e banco local (Dexie)
- [x] Novo serviço, lista, detalhe, contratantes, ajustes
- [x] Backup (exportar/importar)
- [x] Relatórios (ano e mês)
- [x] Editar serviço, editar e excluir contratantes
- [x] Lembrete de backup
- [x] Publicado no GitHub Pages
- [ ] Importar a planilha antiga (CSV)
- [ ] Busca de serviços
