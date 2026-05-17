# CobranControl — Sistema de Controle de Cobranças

Sistema web profissional para controle de cobranças, devedores e pagamentos, com autenticação segura e persistência em Firebase.

## 🛠 Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | React 18 |
| Banco de Dados | Firebase Firestore |
| Autenticação | Firebase Authentication |
| Hospedagem | Firebase Hosting |
| Exportação | jsPDF + XLSX |

---

## 📁 Estrutura do Projeto

```
src/
├── components/
│   ├── auth/          # Login
│   ├── dashboard/     # Dashboard principal
│   ├── devedores/     # Lista e detalhes de devedores
│   ├── dividas/       # Listagem geral de dívidas
│   ├── pagamentos/    # Histórico de pagamentos
│   ├── relatorios/    # Relatórios + exportação
│   └── shared/        # Layout, Sidebar, PrivateRoute
├── contexts/          # AuthContext
├── services/          # firebase.js + firestoreService.js
└── styles/            # global.css
```

---

## 🔥 Passo 1 — Criar projeto no Firebase

1. Acesse [https://console.firebase.google.com](https://console.firebase.google.com)
2. Clique em **"Adicionar projeto"** → dê um nome (ex: `cobrancas-system`)
3. Desative o Google Analytics (opcional) → **Criar projeto**

### Ativar Authentication
4. No menu lateral: **Authentication** → **Começar**
5. Aba **Sign-in method** → habilite **E-mail/senha**
6. Aba **Users** → clique **Adicionar usuário**:
   - `carolline.bhz@gmail.com` com senha segura
   - `atacadoopticomg.financeiro@gmail.com` com senha segura

### Ativar Firestore
7. No menu lateral: **Firestore Database** → **Criar banco de dados**
8. Escolha **Modo de produção** → selecione a região `us-east1` (ou `southamerica-east1`) → **Ativar**

### Obter credenciais
9. Acesse **Configurações do projeto** (ícone ⚙️) → aba **Geral**
10. Role até **Seus apps** → clique **</>** (Web) → registre com nome `cobrancas-web`
11. **Copie** o objeto `firebaseConfig` exibido

---

## 🔧 Passo 2 — Configurar o projeto local

```bash
# Clone o repositório (após criar no GitHub)
git clone https://github.com/seu-usuario/cobrancas-system.git
cd cobrancas-system

# Instale as dependências
npm install
```

Edite o arquivo `src/services/firebase.js` e substitua as credenciais:

```js
const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO_ID",
  storageBucket: "SEU_PROJETO.appspot.com",
  messagingSenderId: "SEU_MESSAGING_ID",
  appId: "SEU_APP_ID"
};
```

---

## 🔒 Passo 3 — Aplicar regras de segurança

No console Firebase → **Firestore** → aba **Regras**, cole o conteúdo do arquivo `firestore.rules`.

Clique em **Publicar**.

---

## 🏃 Passo 4 — Rodar localmente

```bash
npm start
```

O sistema abrirá em `http://localhost:3000`.

---

## 🚀 Passo 5 — Deploy no Firebase Hosting

### Instalar Firebase CLI
```bash
npm install -g firebase-tools
firebase login
```

### Inicializar Firebase no projeto
```bash
firebase init
```
- Selecione: **Hosting** e **Firestore**
- Selecione o projeto criado
- Public directory: `build`
- Configure as single-page app: **Yes**
- Não sobrescreva `public/index.html`

### Build e deploy
```bash
npm run build
firebase deploy
```

A URL do seu sistema será exibida no terminal (ex: `https://cobrancas-system.web.app`).

---

## 🐙 Passo 6 — GitHub + Deploy automático (CI/CD)

```bash
# No repositório GitHub, vá em:
# Settings → Secrets and variables → Actions
# Adicione o secret: FIREBASE_SERVICE_ACCOUNT
# (obtenha em: Firebase → Configurações → Contas de serviço → Gerar nova chave privada)
```

Crie `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Firebase Hosting
on:
  push:
    branches: [main]
jobs:
  build_and_deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with: { node-version: '18' }
      - run: npm ci
      - run: npm run build
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          channelId: live
          projectId: SEU_PROJETO_ID
```

---

## 📋 Funcionalidades

| Módulo | Funcionalidades |
|---|---|
| **Dashboard** | KPIs financeiros, alertas de vencimento, cobranças atrasadas |
| **Devedores** | CRUD completo, busca, visualização de dívidas por devedor |
| **Dívidas** | Listagem geral, filtros por status, saldo automático |
| **Pagamentos** | Parcial e total, 5 formas, histórico completo |
| **Relatórios** | Por período, exportação PDF e Excel |

---

## 🔐 Segurança

- Autenticação restrita a e-mails autorizados
- Regras Firestore validam o e-mail server-side
- Proteção de rotas no frontend
- Usuário não autorizado é deslogado automaticamente

---

## 💡 Plano gratuito Firebase (Spark)

| Recurso | Limite gratuito |
|---|---|
| Firestore reads | 50.000/dia |
| Firestore writes | 20.000/dia |
| Hosting | 10 GB/mês |
| Authentication | Ilimitado |

Para uso em pequenos negócios, o plano gratuito é mais que suficiente.
