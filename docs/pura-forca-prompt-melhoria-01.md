# PURA FORÇA — QUALITY GATE, AUDITORIA E HOMOLOGAÇÃO MASTER

Atue como Principal Software Architect, Staff Software Engineer, Senior QA Engineer, DevSecOps Engineer e especialista em e-commerce, React Native, Expo, TypeScript, Supabase e PostgreSQL.

Após concluir os comandos anteriores, execute uma auditoria completa de tudo que foi desenvolvido.

Não considere uma funcionalidade concluída apenas porque existem arquivos, componentes ou interfaces relacionados a ela.

Valide seu funcionamento efetivo.

## 1. Organização do projeto

- Identificar a raiz Git e a raiz Expo.
- Verificar possíveis diretórios duplicados.
- Consolidar a estrutura sem perder código.
- Validar package.json, lockfile e dependências.
- Validar variáveis de ambiente.
- Garantir que secrets não estejam versionados.
- Revisar arquitetura feature-first.
- Remover código morto e duplicações.

## 2. Auditoria do frontend

Comparar todas as telas com o mockup aprovado pelo cliente.

Preservar:

- Logo original.
- Slogan oficial.
- Identidade visual.
- Fundo branco e cinza-claro.
- Botões escuros.
- Vermelho pontual.
- Aparência comercial, natural e sem estética artificial.

Validar desktop, notebook, tablet e smartphone.

Testar todas as rotas, botões, formulários, filtros, modais, carrosséis e fluxos de navegação.

Corrigir componentes quebrados, imagens ausentes, erros de alinhamento e problemas de responsividade.

## 3. Auditoria do Supabase

Validar:

- Conexão remota.
- 49 tabelas existentes.
- 5 buckets de Storage.
- Tipagens TypeScript.
- Migrations.
- Foreign keys.
- Constraints.
- Índices.
- RLS.
- Grants.
- Funções SECURITY DEFINER.
- Triggers.
- View financeira.
- Isolamento entre usuários.
- Isolamento entre parceiros.

Garantir que a baseline de migrations contemple também funções do schema private, triggers do Auth, políticas de Storage e configurações necessárias para reproduzir o ambiente.

Não assumir que o db pull exportou automaticamente todos esses recursos.

Não recriar tabelas existentes.

Não executar operações destrutivas.

## 4. Auditoria de integrações

Classificar cada integração como:

- Implementada e testada.
- Implementada, aguardando homologação.
- Mockada.
- Parcialmente implementada.
- Não implementada.
- Bloqueada por credenciais.

Auditar:

- Supabase Auth.
- Supabase Storage.
- Asaas.
- Melhor Envio.
- Resend.
- ViaCEP.
- Vercel.

Não inventar credenciais ou resultados.

## 5. Auditoria financeira

Validar integralmente:

- Preços.
- Quantidades.
- Descontos.
- Cupons.
- Fretes.
- Estoque.
- Reservas.
- Pedidos.
- Pagamentos.
- Comissões.
- Créditos.
- Estornos.
- Resgates.
- Idempotência.
- Concorrência.

O backend deverá ser a única fonte de verdade financeira.

Testar tentativas de manipulação de preços, saldos, cupons e permissões pelo frontend.

## 6. Testes automatizados

Executar todos os scripts disponíveis de:

- Lint.
- Typecheck.
- Testes unitários.
- Testes de integração.
- Testes de banco.
- Testes RLS.
- Testes end-to-end.
- Build web.

Corrigir os problemas encontrados.

Não desabilitar testes ou regras de lint apenas para aprovar o pipeline.

## 7. Versionamento

Trabalhar em branches por funcionalidade.

Realizar commits pequenos, organizados e descritivos.

Utilizar Conventional Commits.

Realizar merge na main somente após os quality gates aplicáveis estarem aprovados.

Não realizar force push.

Não versionar credenciais.

Não publicar automaticamente em produção.

## 8. Documentação permanente

Criar ou atualizar:

- PROJECT_STATUS.md
- CLAUDE.md
- README.md
- docs/ARCHITECTURE.md
- docs/DATABASE_SCHEMA.md
- docs/BACKEND_IMPLEMENTATION_STATUS.md
- docs/SECURITY_AUDIT.md
- docs/TEST_REPORT.md
- docs/PRODUCTION_READINESS.md
- docs/DEPLOYMENT.md
- docs/NEXT_STEPS.md
- CHANGELOG.md

O PROJECT_STATUS.md deverá conter:

- Objetivo do projeto.
- Stack tecnológica.
- Arquitetura atual.
- Fases concluídas.
- Fases em andamento.
- Funcionalidades reais.
- Funcionalidades mockadas.
- Bloqueios.
- Débitos técnicos.
- Último commit relevante.
- Próxima tarefa recomendada.

Atualizar esse arquivo a cada entrega para permitir continuidade em novas sessões do Claude Code.

## 9. Preparação para produção

Preparar uma versão de demonstração na Vercel.

Manter checkout real desativado.

Não expor dados fictícios como ofertas reais.

Preparar checklist de homologação comercial, financeira, logística, fiscal e de segurança.

A publicação definitiva deverá depender de autorização.

## 10. Relatório final

Apresentar um relatório executivo e técnico contendo:

- Percentual estimado de conclusão por módulo.
- Quantidade de telas implementadas.
- Rotas disponíveis.
- Repositories implementados.
- Edge Functions implementadas.
- Tabelas utilizadas.
- Testes executados.
- Testes aprovados e reprovados.
- Status do build.
- Status das integrações.
- Problemas encontrados.
- Correções realizadas.
- Pendências.
- Riscos para produção.
- Próximas cinco tarefas prioritárias.

Execute a auditoria efetivamente, corrija os problemas e prepare o projeto para homologação.

Não entregue apenas um relatório teórico.