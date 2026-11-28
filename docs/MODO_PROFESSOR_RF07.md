# Roteiro de teste manual: RF07 (Pagamento) e RF01.1.8 (Rejeitar pagamento)

Use um projeto de desenvolvimento ligado a um banco Supabase **de teste**. Não rode esses passos com dados reais de clientes.

## Preparação

1. Aplique `supabase/modulo15_rf07_pagamento.sql` no banco de teste. A migration é idempotente e não apaga dados. Ela:
   - aceita as formas `pix`, `cartao`, `boleto` e `dinheiro`;
   - adiciona `rejeitado_por`, `motivo_rejeicao`, `data_rejeicao` e `confirmado_por` em `pagamento`;
   - cria as funções `rejeitar_pagamento` e `confirmar_pagamento_dinheiro`.
2. Inicie as rotas com `npm run dev:vercel` (com a CLI da Vercel). As rotas novas são `POST /api/payment/reject` e `POST /api/payment/confirm-cash`.
3. Tenha um comprador com endereço e coordenadas válidos, e dois vendedores com produtos em estoque.

## RF07: Pagamento

| # | Passo | Resultado esperado |
|---|---|---|
| 1 | Abra o checkout sem escolher forma de pagamento e clique em **Finalizar compra**. | Aviso "Escolha a forma de pagamento." O pedido não é criado. |
| 2 | Confira as opções. | Pix, Cartão de crédito, Boleto e Dinheiro aparecem. |
| 3 | Com produtos de **dois** vendedores, tente escolher Dinheiro. | Opção desativada: "Dinheiro só vale para pedidos de um único vendedor." |
| 4 | Com **um** vendedor e **entrega**, tente escolher Dinheiro. | Opção desativada: "Dinheiro só vale para retirada em mãos." |
| 5 | Finalize com Pix (ou Cartão, ou Boleto). | Pedido em "Aguardando pagamento". No banco, `pagamento` tem a forma, o valor, o `pedido_id` e `status = 'pendente'`. |
| 6 | No detalhe do pedido, confira o bloco "Pagamento" do resumo. | Forma e situação ("Pendente") visíveis. |
| 7 | Clique em **Simular pagamento aprovado**. | Mensagem "Pagamento aprovado! O pedido está em preparo." Pagamento `aprovado`, pedido `em_preparo`. |
| 8 | Finalize um pedido de um vendedor, com retirada, pagando em Dinheiro. | O comprador vê "Pague … ao vendedor na retirada" e **nenhum** botão de simular. |
| 9 | Envie `POST /api/payment/mock-confirm` para esse pedido em dinheiro. | Erro 400: "Pagamento em dinheiro é confirmado pelo vendedor, na retirada." Pedido continua aguardando. |
| 10 | Como vendedor, abra o pedido em dinheiro e clique em **Confirmar recebimento**. | Pagamento `aprovado`, `confirmado_por` = vendedor, pedido `em_preparo`. |

## RF01.1.8: Rejeitar pagamento

| # | Passo | Resultado esperado |
|---|---|---|
| 1 | Crie um pedido com pagamento pendente. Anote o estoque dos produtos. | Estoque já descontado pelo checkout. |
| 2 | Como vendedor do pedido, abra o pedido no painel e clique em **Rejeitar pagamento**. | Aparece o campo "Motivo da rejeição (opcional)", limitado a 500 caracteres. |
| 3 | Escreva um motivo e clique em **Confirmar rejeição**. | Mensagem "Pagamento rejeitado. O pedido foi cancelado e o estoque voltou." |
| 4 | Consulte `pagamento` no banco. | `status = 'rejeitado'` (o REJECTED do requisito), `rejeitado_por` = id do vendedor, `motivo_rejeicao` = o texto, `data_rejeicao` preenchida. |
| 5 | Consulte `pedido`, `entrega` e `produto`. | Pedido e entregas `cancelado`; estoque devolvido. |
| 6 | Como comprador, abra o pedido. | Aviso "Pagamento rejeitado" com quem rejeitou, a data e o motivo; situação "Rejeitado"; notificação recebida. |
| 7 | Repita sem motivo. | Rejeição aceita; o comprador vê "Motivo: não informado." |
| 8 | Tente rejeitar de novo, ou rejeitar um pagamento já aprovado. | Erro: "Este pagamento já foi rejeitado." / "Só é possível rejeitar um pagamento pendente." |
| 9 | Como outro vendedor, que não participa do pedido, envie `POST /api/payment/reject`. | Erro 403: "Este pedido não pertence à sua loja." |
| 10 | Como comprador, envie `POST /api/payment/reject`. | Erro 403: "Somente vendedores podem usar este recurso." |
| 11 | Depois de rejeitado, tente `POST /api/payment/mock-confirm`. | Erro 400: o pagamento rejeitado não pode mais ser aprovado. |
| 12 | Num pedido com produtos de **dois** vendedores, abra o pedido como um deles. | Não aparece "Rejeitar pagamento". Via `POST /api/payment/reject`, erro 403: "Pedidos com mais de um vendedor não podem ter o pagamento rejeitado por um vendedor." Nada é cancelado. |

## Registro do teste

| Data | Quem testou | Ambiente | Resultado | Observações |
|---|---|---|---|---|
| | | | | |
