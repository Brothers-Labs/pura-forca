# Próximos passos

Ordem recomendada. Itens marcados com **autorização** escrevem no projeto Supabase remoto, que está
marcado como produção, e só podem ser executados com aprovação explícita.

## Cinco tarefas prioritárias

1. **Liberar a vitrine no Supabase (autorização).** Rodar `supabase migration repair --status applied
   20261126000000`, revisar e aplicar `20261126010000_storefront_public_access.sql` e o seed
   `supabase/seeds/store_settings_structure.sql`. Resolve SEC-01 e SEC-02.
2. **Catálogo e Auth para homologação (autorização).** Cadastrar produtos reais, ou usar dados
   demonstrativos num projeto Supabase separado. Configurar Site URL, Redirect URLs e o template de
   recuperação de senha. Criar contas de teste de cliente, parceiro e admin.
3. **Decidir pedido de visitante.** O banco exige `orders.customer_id`. Optar entre login obrigatório
   no checkout ou cliente convidado criado no servidor. A decisão define o contrato da Edge Function.
4. **Edge Functions de carrinho, cupom, frete e checkout.** O preço, o estoque (reserva), o cupom e o
   frete são recalculados no servidor, numa transação idempotente. Os testes de manipulação de
   `tests/integration/mock-commerce.test.ts` passam a valer como critério de aceite do servidor.
5. **Asaas sandbox e webhook.** Requer chave sandbox, guardada nos secrets das Edge Functions. Cobre
   Pix, boleto e cartão; o webhook verifica o token e grava eventos com `provider_event_id` único.

## Depois

- Portal de parceiros e admin no Supabase, com upload de imagens no Storage.
- Melhor Envio (cotação, etiqueta, rastreio) e proxy de CEP (ViaCEP).
- E-mails transacionais (Resend) e SMTP próprio no Supabase Auth.
- Coluna de CPF em `profiles` com grant por coluna.
- Content-Security-Policy e testes de isolamento RLS com contas reais.
- Demonstração na Vercel (`vercel` para gerar um preview; produção só com autorização).
