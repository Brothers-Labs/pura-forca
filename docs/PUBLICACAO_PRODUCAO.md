# Publicação de produção: Supabase e Vercel

Em produção, os dados comerciais vêm exclusivamente do Supabase. O navegador mantém sessão,
seleção de produtos e estado de interface; preços, estoque, cupons e pedidos são validados no
servidor. Recursos ainda sem implementação Supabase ficam indisponíveis e não chamam uma API REST
alternativa. Mock Mode permanece restrito a testes, desenvolvimento e demonstrações.

## Ordem automática de publicação

1. O PR para `main` executa lint, tipos, testes, build, E2E e migrations num banco descartável.
2. Após o merge, o push da `main` precisa passar novamente pelos jobs de qualidade e banco.
3. O job de produção confirma a versão da `main` e a configuração Supabase da Vercel.
4. O job verifica e aplica as migrations pendentes no Supabase de produção.
5. Somente após o sucesso das migrations, compila e publica o frontend na Vercel.

PRs não alteram o banco de produção. A publicação Git automática da `main` está desativada em
`vercel.json` para impedir que a Vercel publique antes das migrations. Previews de outras branches
continuam disponíveis. Falhas no preflight, nas migrations ou no build interrompem a publicação.

## Configuração necessária no GitHub

Em **Settings → Secrets and variables → Actions**, cadastrar os secrets abaixo. Se forem secrets
do environment, usar o environment `production`, que é o utilizado pelo job.

| Secret                            | Origem                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| `SUPABASE_ACCESS_TOKEN`           | Token pessoal do Supabase com acesso ao projeto                                            |
| `SUPABASE_DB_PASSWORD` (opcional) | Senha do banco, quando não for usado o papel temporário criado pelo access token da CLI v3 |
| `SUPABASE_PROJECT_ID`             | Referência do projeto Supabase; precisa corresponder à URL pública da Vercel               |
| `VERCEL_TOKEN`                    | Token de deploy da conta/equipe da Vercel                                                  |
| `VERCEL_ORG_ID`                   | ID da equipe/conta da Vercel                                                               |
| `VERCEL_PROJECT_ID`               | ID do projeto `pura-forca` na Vercel                                                       |

Essas credenciais não usam o prefixo `EXPO_PUBLIC_` e não devem entrar em arquivos versionados.
O processo de build não recebe o token administrativo nem a senha do Supabase. Arquivos da CLI
em `.vercel/` estão ignorados pelo Git.

Na Vercel, o ambiente Production deve conter `EXPO_PUBLIC_APP_ENV=production`,
`EXPO_PUBLIC_DATA_SOURCE=supabase`, a URL do mesmo projeto e sua chave publicável. O preflight
recusa uma fonte diferente, outro projeto Supabase ou uma chave que não seja publicável.

## Validação e recuperação

- Acompanhar os três jobs do workflow `CI`: banco, qualidade e publicação de produção.
- Não considerar uma versão publicada apenas porque os testes passaram: o job de produção também
  precisa concluir com sucesso.
- Em caso de falha, corrigir a causa e reexecutar o job apropriado. Migrations já registradas não
  devem ser reaplicadas manualmente nem editadas; correções de schema usam nova migration.
- Depois do deploy, homologar um pedido no domínio definitivo: cotação, mensagem, registro no
  admin e conversão com baixa de estoque. Não enviar pedidos reais nos testes automatizados.

## Commits

Usar títulos e resumos em português. O corpo deve descrever o comportamento entregue, migrations
incluídas e a validação realizada, sem credenciais ou dados pessoais.
