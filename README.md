# App financeiro do eletricista

Controle financeiro simples, feito para o celular, para um eletricista autônomo que presta serviço terceirizado (energia solar e ar-condicionado). Substitui uma planilha que ele preenchia todo dia.

> **Status:** em design. As telas e o modelo de dados estão prontos; a programação do app ainda não começou.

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

## Próximos passos

- [ ] Esqueleto do PWA e banco local
- [ ] Tela de Novo serviço funcionando de ponta a ponta
- [ ] Contratantes, Ajustes e relatórios
- [ ] Backup (exportar/importar)
- [ ] Publicar no GitHub Pages
