## Resumo
<!-- Descreva brevemente o que este PR resolve ou adiciona -->

Closes #

## Tipo de mudança
- [ ] `feat` — Nova funcionalidade
- [ ] `fix` — Correção de bug
- [ ] `refactor` / `ux` — Melhoria visual ou refatoração
- [ ] `docs` / `chore` / `ci` — Documentação, configuração ou CI/CD

## Checklist SDD & Qualidade
- [ ] Specs em `specs/` atualizadas (se houve mudança de regra de negócio ou contrato da API)
- [ ] Dinheiro sempre em centavos inteiros (`*Cents`, zero float)
- [ ] Domínio puro em `src/domain/` sem dependências de React/DB
- [ ] Testes Vitest adicionados/atualizados e passando (`npm run test:run` e `npm --prefix api run test:run`)
- [ ] `npm run typecheck && npm run build` passando sem erros
- [ ] Nenhum segredo (`.env.local`, `api/.dev.vars`, `.neon`) incluído no PR
