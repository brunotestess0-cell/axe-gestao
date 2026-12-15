# Axé Gestão 🥋

Sistema web de gestão para academias de capoeira — cadastro de alunos, carteirinha com QR Code, turmas e horários, professores, responsáveis, frequência, financeiro e dashboard administrativo.

Feito em **React + TypeScript + Vite + Tailwind CSS**. Roda 100% local (dados no navegador) para testes e usa **Supabase** (banco + autenticação) e **Cloudflare Pages** na publicação.

---

## 1. Rodar localmente

```bash
cd academia-capoeira
npm install
npm run dev
```

Abra **http://localhost:5173**

> **Windows:** se o PowerShell bloquear o `npm` (“execução de scripts desabilitada”), use o arquivo **`iniciar.bat`** (duplo clique) ou execute pelo Prompt de Comando (`cmd`).

### Acesso de demonstração (modo local)

| E-mail | Senha |
| --- | --- |
| `admin@axe.com` | `capoeira123` |

O sistema já vem com **dados de demonstração**: 15 alunos (incluindo menores com responsáveis), 3 professores, 5 turmas, mensalidades de 8 meses, despesas, frequência e histórico.

> No modo local os dados ficam no `localStorage` do navegador. Use **Configurações → Exportar backup** para guardar uma cópia em JSON. Ao preencher o `.env` com o Supabase, o login passa a ser real (e-mail/senha) e os dados vão para a nuvem.

---

## 2. Funcionalidades

### Obrigatórias (solicitadas)
- **Cadastro de alunos** — dados pessoais, foto, contato, endereço, plano, status, corda/graduação, saúde, turmas e responsáveis. Matrícula gerada automaticamente.
- **Carteirinha** — frente e verso no padrão CR80 (85,6 × 54 mm), com foto, dados, validade e **QR Code**. O QR abre uma **página pública de verificação** (`/verificar/:matricula`) com nome, graduação, plano, situação e validade — sem expor CPF, endereço ou telefone. Impressão com um clique.
- **Professores e turmas** — cadastro de mestres/contramestres com graduação, e turmas com dias da semana, horário de início/fim, nível, sala, capacidade e professor.
- **Responsáveis** — cadastro completo, vínculo com vários alunos e **bloqueio de exclusão** quando o aluno menor ficaria sem responsável.
- **Relatórios financeiros** — faturado, recebido, em aberto, atrasado, despesas e saldo; gráfico de 12 meses; formas de pagamento; inadimplência; exportação CSV.
- **Histórico individual** — linha do tempo com matrícula, graduações, exames, eventos, ocorrências, observações e pagamentos.
- **Dashboard administrativo** — KPIs, aulas do dia, aniversariantes, alertas (inadimplência, menores sem responsável, turmas lotadas), ocupação das turmas e movimentações recentes.

### Extras incluídos
- **Supabase Auth** com login por e-mail/senha, criação de conta, confirmação de e-mail, recuperação e alteração de senha. Sem Supabase configurado, o sistema usa o login local de demonstração.
- **Frequência/chamada** por turma e data, com presença, falta, falta justificada e estatísticas.
- **Geração de mensalidades em lote** para todos os alunos ativos.
- Baixa de pagamento em um clique, com registro automático no histórico.
- **Planos** configuráveis (valor, descrição, ativo/inativo).
- **Backup completo** em JSON (exportar/importar), restauração da demo e zeragem da base.
- Busca e filtros em todas as listagens; layout responsivo.
- QR Code aponta para `SEU_SITE/verificar/:matricula` (configurável em **Configurações**; se vazio, usa o próprio domínio do app).

---

## 3. Estrutura do projeto

```
academia-capoeira/
├─ src/
│  ├─ components/        # UI, layout, gráficos, modal de pagamento
│  ├─ lib/
│  │  ├─ types.ts        # modelos de dados
│  │  ├─ seed.ts         # dados de demonstração
│  │  ├─ storage.ts      # localStorage + adaptador Supabase
│  │  ├─ auth.tsx        # Supabase Auth (com fallback local)
│  │  ├─ store.tsx       # estado global e persistência
│  │  ├─ selectors.ts    # cálculos financeiros/frequência
│  │  └─ format.ts       # moeda, datas, máscaras, CSV
│  └─ pages/             # Dashboard, Alunos, Carteirinha, Turmas, ...
├─ supabase/schema.sql   # tabelas, índices, views públicas e políticas RLS
├─ public/_redirects     # fallback de rotas no Cloudflare Pages
└─ .env.example
```

---

## 4. Publicar com Supabase + Cloudflare

### 4.1 Criar o banco no Supabase
1. Crie um projeto em <https://supabase.com>.
2. Abra **SQL Editor** e execute o conteúdo de `supabase/schema.sql`.
3. Em **Project Settings → API**, copie a `Project URL` e a `anon public key`.

### 4.2 Criar o primeiro usuário (Supabase Auth)
1. Em **Authentication → Users**, clique em **Add user → Create new user**.
2. Informe e-mail e senha e marque **Auto Confirm User**.
3. Esse usuário acessa o painel. Para dar acesso a outras pessoas da equipe, repita o processo.

> O cadastro público pela tela de login fica **desativado por padrão** — assim ninguém de fora cria conta e vê os dados. Se quiser permitir, defina `VITE_ALLOW_SIGNUP=true` e mantenha a confirmação de e-mail ativa no Supabase. Também é possível desativar cadastros em **Authentication → Providers → Email → Enable sign ups**.

### 4.3 Testar localmente com o banco na nuvem
Crie o arquivo `.env` na raiz:

```env
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Reinicie o `npm run dev`. A tela de login passa a indicar **“Supabase Auth conectado”**, o rodapé do menu mostra **“Conectado ao Supabase”** e os dados saem do navegador para a nuvem.

> Com o Supabase configurado e as tabelas vazias, o sistema começa **sem dados fictícios**, para você cadastrar a academia de verdade. Se quiser carregar a demonstração, use **Configurações → Restaurar dados de demonstração**.
>
> No modo local (sem `.env`), os dados continuam no `localStorage` e o login é o de demonstração.

### 4.4 Publicar no Cloudflare Pages
1. Envie o projeto para um repositório Git (GitHub/GitLab).
2. No Cloudflare, acesse **Workers & Pages → Create → Pages → Connect to Git**.
3. Configure:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (e, se quiser cadastro público, `VITE_ALLOW_SIGNUP=true`)
4. Publique. O arquivo `public/_redirects` já resolve as rotas do React no Pages.

Alternativa por linha de comando:

```bash
npm run build
npx wrangler pages deploy dist --project-name axe-gestao
```

### 4.5 Ajustar as URLs de autenticação no Supabase
Depois do primeiro deploy, em **Authentication → URL Configuration**:

- **Site URL:** `https://seu-projeto.pages.dev` (ou seu domínio).
- **Redirect URLs:** adicione `https://seu-projeto.pages.dev/**` (cobre `/redefinir-senha`).

Sem esse ajuste, os links de confirmação e de recuperação de senha apontam para `localhost`.

### 4.6 Antes de abrir ao público (importante)
- As políticas RLS do `schema.sql` liberam acesso **somente para usuários autenticados**. A chave anônima só lê as views públicas de verificação da carteirinha.
- **Fotos**: hoje são salvas em base64 no banco. Para produção, use o **Supabase Storage** e guarde apenas a URL.
- Revise quem tem acesso: cada usuário autenticado vê e edita todos os dados da academia (equipe administrativa).
- Evite editar o sistema em dois computadores ao mesmo tempo: a sincronização grava a base inteira a cada alteração (ideal para uma equipe pequena, na secretaria).
- Faça backup periódico (Configurações → Exportar backup) antes de mudanças grandes.
- Opcional: configure um domínio próprio no Cloudflare Pages.

---

## 5. Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Pré-visualiza o build (teste antes de publicar) |
| `npm run typecheck` | Verificação de tipos |

---

## 6. Próximos passos sugeridos
- Perfis e permissões (administrador, professor, aluno).
- Portal do aluno para consultar mensalidades e frequência.
- Envio de cobranças por WhatsApp/e-mail e integração Pix.
- Upload de fotos no Supabase Storage.
- App mobile (PWA) para chamada offline.

Axé! 🎶
