# App financeiro do eletricista

Controle financeiro simples, feito para o celular, para um eletricista autônomo que presta serviço terceirizado (energia solar e ar-condicionado). Substitui uma planilha que ele preenchia todo dia.

> **Status:** primeira versão funcionando em [`app/`](app): cadastrar, editar e listar serviços, contratantes, relatórios (ano e mês), ajustes e backup com lembrete.

## O problema

Ele cadastra cada serviço que faz e quer saber quanto realmente lucrou: o que cobrou, o que gastou com ferramenta, ajudante e carro, e quanto ainda tem a receber. Usa só no celular, sozinho. Planilha no celular é ruim de preencher.

## A solução

Um **PWA** (app instalável pelo navegador) gratuito, que funciona offline e guarda os dados no próprio aparelho.

- HTML, CSS e JavaScript, sem servidor
- Banco **IndexedDB** (com a biblioteca Dexie)
- Hospedagem gratuita no GitHub Pages
- Backup manual: exportar e importar um arquivo

## Telas

Protótipo navegável em [`telas/`](telas) (abra o `1-Inicio.html` no navegador):

1. Início: lucro do mês, valor a receber e serviços pendentes
2. Novo serviço: dados, itens instalados, deslocamento, gastos e resultado
3. Serviços: lista do mês com filtro por pago/pendente
4. Detalhe do serviço
5. Contratantes: empresas para quem ele trabalha
6. Ajustes: carro, preço da gasolina, itens e backup
7. Editar item
8. Relatório do ano: lucro anual, média mensal, gastos com ferramenta e carro
9. Relatório do mês

## Estrutura do código

```
app/
├── index.html
├── sw.js, manifest.webmanifest   (offline e instalação)
├── css/
│   ├── base.css          cores, tipografia, layout geral
│   ├── componentes.css   cartões, botões, campos, listas
│   ├── navegacao.css     barra de abas e cabeçalhos
│   └── relatorio.css     gráfico e barras dos relatórios
└── js/
    ├── main.js           rotas (#/...) e inicialização
    ├── db.js             banco (Dexie), configurações, backup
    ├── calc.js           contas: lucro, combustível, totais
    ├── fmt.js            dinheiro, datas, textos
    ├── ui.js             peças de tela reaproveitadas
    └── telas/            uma tela por arquivo
        inicio, servicos, formulario, detalhe,
        contratantes, ajustes, relatorio
```

## Modelo de dados

Três coleções: **contratantes**, **veículos** e **serviços**. Itens instalados e gastos ficam dentro de cada serviço. O serviço referencia contratante e veículo por id. Lucro, combustível e totais nunca são gravados: são calculados.

![Modelo do banco](docs/modelo-do-banco.png)

Exemplo de um serviço real:

![Exemplo de serviço](docs/exemplo-servico.png)

## Decisões

- **PWA em vez de app nativo (Flutter):** zero custo, sem loja de aplicativos, atualização instantânea.
- **IndexedDB em vez de SQLite:** nativo do navegador, sem dependência extra.
- **Contratante separado do nome do serviço:** ele trabalha para empresas, mas chama cada serviço pelo nome da casa do cliente.
- **Valores históricos copiados no serviço** (como o preço da gasolina do dia), para que mudanças futuras não alterem o passado.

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
